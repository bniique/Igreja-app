"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { postersPublicPrefix } from "@/app/app/mural/schema";
import { hasAnyRole, hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { removePosterIfUnused } from "@/lib/posters";
import { notify } from "@/lib/push/server";
import { createClient } from "@/lib/supabase/server";

export type AvisoResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

const schema = z
  .object({
    title: z.string().trim().min(3, "Título com pelo menos 3 letras.").max(120, "Título muito longo."),
    details: z.string().trim().min(5, "Escreva o aviso.").max(2000, "Texto muito longo."),
    eventDate: z
      .string()
      .optional()
      .transform((v) => (v ? v : null))
      .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Data inválida."),
    eventTime: z
      .string()
      .optional()
      .transform((v) => (v ? v.slice(0, 5) : null))
      .refine((v) => v === null || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "Horário inválido."),
    imageUrl: z
      .string()
      .optional()
      .transform((v) => (v ? v : null))
      .refine((v) => v === null || v.startsWith(`${postersPublicPrefix()}avisos/`), "Envie a imagem pelo app."),
    department: z.string().trim().max(60).optional().transform((v) => (v ? v : null)),
    showOnMural: z.boolean(),
    readOnPulpit: z.boolean(),
  })
  .refine((v) => !v.eventTime || v.eventDate, { path: ["eventDate"], message: "Informe a data junto com o horário." })
  .refine((v) => v.showOnMural || v.readOnPulpit, { path: ["showOnMural"], message: "Escolha onde o aviso vai aparecer." });

export type AvisoInput = z.input<typeof schema>;

function refresh() {
  revalidatePath("/app/briefing");
  revalidatePath("/app/midia/avisos");
  revalidatePath("/app");
}

export async function createMuralRequest(input: AvisoInput): Promise<AvisoResult> {
  const me = await getCurrentProfile();
  if (!me || !hasAnyRole(me.roles, ["office", "leader"])) return { ok: false, error: "Somente líderes e o administrativo." };
  const p = schema.safeParse(input);
  if (!p.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of p.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, error: "Confira os campos destacados.", fieldErrors };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("mural_requests").insert({
    title: p.data.title,
    details: p.data.details,
    event_date: p.data.eventDate,
    event_time: p.data.eventTime,
    image_url: p.data.imageUrl,
    department: p.data.department,
    show_on_mural: p.data.showOnMural,
    read_on_pulpit: p.data.readOnPulpit,
    requester_id: me.id,
  });
  if (error) {
    console.error("Falha ao pedir aviso", error);
    return { ok: false, error: `Não foi possível enviar (código: ${error.code}).` };
  }
  await notify({ roles: ["media"], exclude: me.id }, { title: "Novo aviso para postar", body: p.data.title, url: "/app/midia/avisos" });
  refresh();
  return { ok: true };
}

const idSchema = z.uuid();

export async function cancelMuralRequest(id: string): Promise<AvisoResult> {
  const me = await getCurrentProfile();
  if (!me || !idSchema.safeParse(id).success) return { ok: false, error: "Dados inválidos." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("mural_requests")
    .delete()
    .eq("id", id)
    .eq("requester_id", me.id)
    .eq("status", "pending")
    .select("image_url");
  if (error || !data?.length) return { ok: false, error: "Só dá para cancelar enquanto a mídia não publicou." };
  await removePosterIfUnused(supabase, data[0].image_url);
  refresh();
  return { ok: true };
}

/** Mídia: não vai publicar (ex.: repetido); o motivo aparece para quem pediu. */
export async function dismissMuralRequest(id: string, note: string): Promise<AvisoResult> {
  const me = await getCurrentProfile();
  if (!me || !hasRole(me.roles, "media") || !idSchema.safeParse(id).success) return { ok: false, error: "Somente a mídia." };
  const text = note.trim().slice(0, 500);
  if (text.length < 3) return { ok: false, error: "Explique o motivo para o administrativo." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("mural_requests")
    .update({ status: "dismissed", media_note: text, handled_by: me.id })
    .eq("id", id)
    .eq("status", "pending")
    .select("id");
  if (error || !data?.length) return { ok: false, error: "Não foi possível salvar." };
  refresh();
  return { ok: true };
}

/** Descarta imagem enviada e não usada no formulário. */
export async function discardAvisoImage(url: string): Promise<void> {
  const me = await getCurrentProfile();
  if (!me || !hasAnyRole(me.roles, ["office", "leader"])) return;
  const supabase = await createClient();
  await removePosterIfUnused(supabase, url);
}
