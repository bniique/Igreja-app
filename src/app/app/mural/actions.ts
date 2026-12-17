"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { removePosterIfUnused } from "@/lib/posters";
import { notify } from "@/lib/push/server";
import { createClient } from "@/lib/supabase/server";

import { announcementSchema, type AnnouncementInput, type MuralResult } from "./schema";

const idSchema = z.uuid();

async function canManage() {
  const me = await getCurrentProfile();
  return !!me && hasRole(me.roles, "media");
}

function refresh() {
  revalidatePath("/app/mural");
  revalidatePath("/app/pulpito");
  revalidatePath("/app/galeria");
}

export async function saveAnnouncement(
  id: string | null,
  input: AnnouncementInput,
  fromRequestId?: string,
): Promise<MuralResult> {
  if (!(await canManage())) return { ok: false, error: "Somente a equipe de mídia pode publicar no mural." };
  if (id !== null && !idSchema.safeParse(id).success) return { ok: false, error: "Aviso inválido." };

  const parsed = announcementSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, error: "Confira os campos destacados.", fieldErrors };
  }

  const v = parsed.data;
  const row = {
    title: v.title,
    description: v.description,
    is_festivity: v.kind === "festividade",
    event_date: v.eventDate,
    event_time: v.eventTime,
    theme: v.theme,
    preacher: v.preacher,
    singers: v.singers,
    poster_url: v.posterUrl,
    gallery_url: v.galleryUrl,
    reels_url: v.reelsUrl,
    department: v.department,
    show_on_mural: v.showOnMural,
    show_on_pulpit: v.showOnPulpit,
  };

  const supabase = await createClient();
  if (id === null) {
    const { data, error } = await supabase.from("announcements").insert(row).select("id").single<{ id: string }>();
    if (error) {
      console.error("Falha ao publicar aviso", error);
      return { ok: false, error: `Não foi possível publicar (código: ${error.code}).` };
    }
    if (fromRequestId && idSchema.safeParse(fromRequestId).success) {
      const me = await getCurrentProfile();
      await supabase
        .from("mural_requests")
        .update({ status: "published", announcement_id: data.id, handled_by: me?.id ?? null })
        .eq("id", fromRequestId);
      revalidatePath("/app/midia/avisos");
      revalidatePath("/app/briefing");
      revalidatePath("/app");
    }
    // festividade nova no mural: avisa a igreja toda
    if (row.is_festivity && row.show_on_mural) {
      const me = await getCurrentProfile();
      const when = row.event_date ? row.event_date.split("-").reverse().slice(0, 2).join("/") : null;
      await notify(
        { roles: ["member", "reception", "leader", "media", "projection", "pastor", "office", "admin"], exclude: me?.id },
        {
          title: "Nova festividade no mural",
          body: [row.title, when && `${when}${row.event_time ? ` às ${row.event_time.slice(0, 5)}` : ""}`].filter(Boolean).join(" · "),
          url: "/app/mural",
          tag: `festividade-${data.id}`,
        },
      );
    }
    refresh();
    return { ok: true, id: data.id };
  }

  const { data: old } = await supabase.from("announcements").select("poster_url").eq("id", id).maybeSingle<{ poster_url: string | null }>();
  const { error } = await supabase.from("announcements").update(row).eq("id", id);
  if (error) {
    console.error("Falha ao editar aviso", error);
    return { ok: false, error: `Não foi possível salvar (código: ${error.code}).` };
  }
  if (old?.poster_url && old.poster_url !== row.poster_url) await removePosterIfUnused(supabase, old.poster_url);
  refresh();
  return { ok: true, id };
}

export async function deleteAnnouncement(id: string): Promise<MuralResult> {
  if (!(await canManage())) return { ok: false, error: "Sem permissão." };
  if (!idSchema.safeParse(id).success) return { ok: false, error: "Aviso inválido." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("announcements")
    .delete()
    .eq("id", id)
    .select("poster_url")
    .maybeSingle<{ poster_url: string | null }>();
  if (error) {
    console.error("Falha ao excluir aviso", error);
    return { ok: false, error: `Não foi possível excluir (código: ${error.code}).` };
  }
  await removePosterIfUnused(supabase, data?.poster_url);
  refresh();
  return { ok: true, id };
}

/** Remove uma imagem enviada mas não usada (o usuário trocou de imagem antes de salvar). */
export async function discardUploadedPoster(url: string): Promise<void> {
  if (!(await canManage())) return;
  const supabase = await createClient();
  await removePosterIfUnused(supabase, url);
}
