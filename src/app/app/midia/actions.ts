"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { notify } from "@/lib/push/server";
import { createClient } from "@/lib/supabase/server";
import type { MediaRequestStatus } from "@/types/database";

export type MidiaResult = { ok: true } | { ok: false; error: string };

const idSchema = z.uuid();

async function mediaClient(id: string) {
  const me = await getCurrentProfile();
  if (!me || !hasRole(me.roles, "media") || !idSchema.safeParse(id).success) return null;
  return createClient();
}

function refresh() {
  revalidatePath("/app/midia");
  revalidatePath("/app/briefing");
}

const STATUS_MESSAGES: Partial<Record<MediaRequestStatus, string>> = {
  in_progress: "Seu pedido entrou em produção",
  approval: "Sua arte está pronta para aprovar",
  delivered: "Seu pedido foi entregue",
};

async function update(id: string, values: Record<string, unknown>): Promise<MidiaResult> {
  const supabase = await mediaClient(id);
  if (!supabase) return { ok: false, error: "Somente a equipe de mídia." };
  const { data, error } = await supabase.from("media_requests").update(values).eq("id", id).select("id, event_name, requester_id");
  if (error || !data?.length) {
    if (error) console.error("Falha ao atualizar briefing", error);
    return { ok: false, error: `Não foi possível salvar${error ? ` (código: ${error.code})` : ""}.` };
  }
  // avisa quem pediu quando o pedido muda de etapa
  const title = STATUS_MESSAGES[values.status as MediaRequestStatus];
  if (title) {
    const row = data[0] as { event_name: string; requester_id: string };
    await notify({ users: [row.requester_id] }, { title, body: row.event_name, url: "/app/briefing" });
  }
  refresh();
  return { ok: true };
}

const statusSchema = z.enum(["briefing", "in_progress", "approval", "delivered"]);

export async function moveRequest(id: string, status: MediaRequestStatus): Promise<MidiaResult> {
  if (!statusSchema.safeParse(status).success) return { ok: false, error: "Etapa inválida." };
  return update(id, { status });
}

/** Prévia enviada (arquivo já está em media-previews/<id>/...): vai para "Aprovação" do líder. */
export async function attachPreview(id: string, path: string): Promise<MidiaResult> {
  if (!path.startsWith(`${id}/`) || path.includes("..")) return { ok: false, error: "Arquivo inválido." };
  const supabase = await mediaClient(id);
  if (!supabase) return { ok: false, error: "Somente a equipe de mídia." };
  const { data: old } = await supabase.from("media_requests").select("preview_url").eq("id", id).maybeSingle<{ preview_url: string | null }>();
  const r = await update(id, { preview_url: path, status: "approval", leader_approved_at: null, leader_feedback: null });
  if (r.ok && old?.preview_url && old.preview_url !== path) {
    await supabase.storage.from("media-previews").remove([old.preview_url]);
  }
  return r;
}

const linkSchema = z.string().trim().regex(/^https:\/\/\S+$/i, "Cole um link completo, começando com https://").max(500);

export async function deliverRequest(id: string, finalUrl: string): Promise<MidiaResult> {
  const parsed = linkSchema.safeParse(finalUrl);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Link inválido." };
  return update(id, { status: "delivered", final_url: parsed.data });
}

export async function deleteRequest(id: string): Promise<MidiaResult> {
  const supabase = await mediaClient(id);
  if (!supabase) return { ok: false, error: "Somente a equipe de mídia." };
  const { data: files } = await supabase.storage.from("media-previews").list(id);
  const { error } = await supabase.from("media_requests").delete().eq("id", id);
  if (error) return { ok: false, error: `Não foi possível excluir (código: ${error.code}).` };
  if (files?.length) await supabase.storage.from("media-previews").remove(files.map((f) => `${id}/${f.name}`));
  refresh();
  return { ok: true };
}
