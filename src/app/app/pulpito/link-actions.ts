"use server";

import { z } from "zod";

import { hasAnyRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

export type PulpitLinkResult =
  | { ok: true; token: string; expiresAt: string }
  | { ok: false; error: string };

async function canShare() {
  const me = await getCurrentProfile();
  return Boolean(me && hasAnyRole(me.roles, ["reception", "leader"]));
}

/** Devolve o link ativo do culto de hoje (ou cria um novo). */
export async function getPulpitLink(): Promise<PulpitLinkResult> {
  if (!(await canShare())) return { ok: false, error: "Sem permissão para compartilhar." };

  const supabase = await createClient();
  const today = churchToday();
  const { data: existing, error: readError } = await supabase
    .from("pulpit_links")
    .select("token, expires_at")
    .eq("service_date", today)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (readError) {
    console.error("Falha ao ler link do púlpito", readError);
    return { ok: false, error: `Não foi possível gerar o link (código: ${readError.code}).` };
  }
  if (existing) return { ok: true, token: existing.token, expiresAt: existing.expires_at };

  const { data, error } = await supabase
    .from("pulpit_links")
    .insert({})
    .select("token, expires_at")
    .single();
  if (error || !data) {
    console.error("Falha ao criar link do púlpito", error);
    return { ok: false, error: `Não foi possível gerar o link (código: ${error?.code ?? "?"}).` };
  }
  return { ok: true, token: data.token, expiresAt: data.expires_at };
}

const tokenSchema = z.string().regex(/^[0-9a-f]{64}$/);

/** Cancela o link: quem tiver o QR/link perde o acesso na hora. */
export async function revokePulpitLink(token: string): Promise<{ ok: boolean; error?: string }> {
  if (!(await canShare())) return { ok: false, error: "Sem permissão." };
  if (!tokenSchema.safeParse(token).success) return { ok: false, error: "Link inválido." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("pulpit_links")
    .update({ revoked_at: new Date().toISOString() })
    .eq("token", token)
    .is("revoked_at", null);
  if (error) {
    console.error("Falha ao cancelar link do púlpito", error);
    return { ok: false, error: `Não foi possível cancelar (código: ${error.code}).` };
  }
  return { ok: true };
}
