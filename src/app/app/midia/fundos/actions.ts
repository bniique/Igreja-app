"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type FundoResult = { ok: true } | { ok: false; error: string };

const CATEGORIES = ["louvores", "harpa", "biblia", "avisos", "visitantes"] as const;

function bgPrefix() {
  return `${getSupabaseEnv().url}/storage/v1/object/public/backgrounds/`;
}

const fundoSchema = z.object({
  title: z.string().trim().min(2, "Dê um nome ao fundo.").max(60, "Nome muito longo."),
  category: z.enum(CATEGORIES, { error: "Escolha a categoria." }),
  mediaType: z.enum(["image", "video"]),
  url: z.string().refine((v) => v.startsWith(bgPrefix()), "Envie o arquivo pelo app."),
  overlay: z.coerce.number().min(0).max(0.9),
  isDefault: z.boolean(),
});

export type FundoInput = z.input<typeof fundoSchema>;

async function guard() {
  const me = await getCurrentProfile();
  return !!me && hasRole(me.roles, "media");
}

function refresh() {
  revalidatePath("/app/midia/fundos");
}

export async function createFundo(input: FundoInput): Promise<FundoResult> {
  if (!(await guard())) return { ok: false, error: "Somente a mídia cadastra fundos." };
  const parsed = fundoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  const v = parsed.data;
  const supabase = await createClient();
  if (v.isDefault) await supabase.from("projection_backgrounds").update({ is_default: false }).eq("category", v.category).eq("is_default", true);
  const { error } = await supabase.from("projection_backgrounds").insert({
    title: v.title,
    category: v.category,
    media_type: v.mediaType,
    image_url: v.url,
    overlay_opacity: v.overlay,
    is_default: v.isDefault,
  });
  if (error) {
    console.error("Falha ao salvar fundo", error);
    return { ok: false, error: "Não foi possível salvar o fundo." };
  }
  refresh();
  return { ok: true };
}

const updateSchema = z.object({
  id: z.uuid(),
  overlay: z.coerce.number().min(0).max(0.9).optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export async function updateFundo(input: z.input<typeof updateSchema>): Promise<FundoResult> {
  if (!(await guard())) return { ok: false, error: "Somente a mídia altera fundos." };
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dados inválidos." };
  const v = parsed.data;
  const supabase = await createClient();
  if (v.isDefault) {
    const { data: row } = await supabase.from("projection_backgrounds").select("category").eq("id", v.id).maybeSingle();
    if (row) await supabase.from("projection_backgrounds").update({ is_default: false }).eq("category", row.category).eq("is_default", true);
  }
  const patch: Record<string, unknown> = {};
  if (v.overlay !== undefined) patch.overlay_opacity = v.overlay;
  if (v.isDefault !== undefined) patch.is_default = v.isDefault;
  if (v.isActive !== undefined) patch.is_active = v.isActive;
  const { error } = await supabase.from("projection_backgrounds").update(patch).eq("id", v.id);
  if (error) return { ok: false, error: "Não foi possível alterar." };
  refresh();
  return { ok: true };
}

export async function deleteFundo(id: string): Promise<FundoResult> {
  if (!(await guard())) return { ok: false, error: "Somente a mídia exclui fundos." };
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Dados inválidos." };
  const supabase = await createClient();
  const { data: row } = await supabase.from("projection_backgrounds").select("image_url").eq("id", id).maybeSingle();
  const { error } = await supabase.from("projection_backgrounds").delete().eq("id", id);
  if (error) return { ok: false, error: "Não foi possível excluir." };
  const url = row?.image_url as string | undefined;
  if (url?.startsWith(bgPrefix())) {
    const path = decodeURIComponent(url.slice(bgPrefix().length).split("?")[0]);
    const rm = await supabase.storage.from("backgrounds").remove([path]);
    if (rm.error) console.error("Falha ao apagar arquivo do fundo", rm.error);
  }
  refresh();
  return { ok: true };
}
