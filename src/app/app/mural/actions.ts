"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

import { announcementSchema, postersPublicPrefix, type AnnouncementInput, type MuralResult } from "./schema";

const idSchema = z.uuid();

async function canManage() {
  const me = await getCurrentProfile();
  return !!me && hasRole(me.roles, "media");
}

/** Caminho do arquivo dentro do bucket, ou null se a URL não é um cartaz nosso. */
function posterPath(url: string | null | undefined) {
  const prefix = postersPublicPrefix();
  if (!url || !url.startsWith(prefix)) return null;
  return decodeURIComponent(url.slice(prefix.length).split("?")[0]);
}

async function removePoster(supabase: Awaited<ReturnType<typeof createClient>>, url: string | null | undefined) {
  const path = posterPath(url);
  if (!path) return;
  const { error } = await supabase.storage.from("posters").remove([path]);
  if (error) console.error("Falha ao apagar cartaz antigo", error);
}

function refresh() {
  revalidatePath("/app/mural");
  revalidatePath("/app/galeria");
}

export async function saveAnnouncement(id: string | null, input: AnnouncementInput): Promise<MuralResult> {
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
  };

  const supabase = await createClient();
  if (id === null) {
    const { data, error } = await supabase.from("announcements").insert(row).select("id").single<{ id: string }>();
    if (error) {
      console.error("Falha ao publicar aviso", error);
      return { ok: false, error: `Não foi possível publicar (código: ${error.code}).` };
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
  if (old?.poster_url && old.poster_url !== row.poster_url) await removePoster(supabase, old.poster_url);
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
  await removePoster(supabase, data?.poster_url);
  refresh();
  return { ok: true, id };
}

/** Remove um cartaz enviado mas não usado (o usuário trocou de imagem antes de salvar). */
export async function discardUploadedPoster(url: string): Promise<void> {
  if (!(await canManage())) return;
  const supabase = await createClient();
  // só apaga se nenhum aviso usa essa imagem
  const { count } = await supabase.from("announcements").select("id", { count: "exact", head: true }).eq("poster_url", url);
  if (!count) await removePoster(supabase, url);
}
