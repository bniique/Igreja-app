"use server";

import { z } from "zod";

import { hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type PushResult = { ok: true } | { ok: false; error: string };

/** Chave pública para o navegador criar a inscrição (null = admin ainda não configurou). */
export async function getPushPublicKey(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("push_public_key");
  return (data as string | null) ?? null;
}

const subSchema = z.object({
  endpoint: z.url().startsWith("https://").max(1000),
  keys: z.object({ p256dh: z.string().min(20).max(200), auth: z.string().min(10).max(100) }),
  userAgent: z.string().max(300).optional(),
});

export async function savePushSubscription(input: z.input<typeof subSchema>): Promise<PushResult> {
  const me = await getCurrentProfile();
  if (!me) return { ok: false, error: "Faça login." };
  const parsed = subSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Inscrição inválida." };
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("push_subscribe", {
    _endpoint: v.endpoint,
    _p256dh: v.keys.p256dh,
    _auth: v.keys.auth,
    _user_agent: v.userAgent ?? null,
  });
  if (error) {
    console.error("Falha ao salvar inscrição de push", error.message);
    return { ok: false, error: "Não foi possível ativar. O SQL das notificações já foi rodado?" };
  }
  return { ok: true };
}

export async function removePushSubscription(endpoint: string): Promise<PushResult> {
  const me = await getCurrentProfile();
  if (!me) return { ok: false, error: "Faça login." };
  const supabase = await createClient();
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  return { ok: true };
}

const setupSchema = z.object({
  publicKey: z.string().regex(/^[A-Za-z0-9_-]{80,100}$/),
  tokenHash: z.string().regex(/^[0-9a-f]{64}$/),
});

/** Admin grava a chave pública nova (a privada vai só para a Vercel). */
export async function setupPush(input: z.input<typeof setupSchema>): Promise<PushResult> {
  const me = await getCurrentProfile();
  if (!me || !hasRole(me.roles, "admin")) return { ok: false, error: "Somente o admin do app." };
  const parsed = setupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Chave inválida." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("push_setup", { _public_key: parsed.data.publicKey, _token_hash: parsed.data.tokenHash });
  if (error) return { ok: false, error: "Não foi possível salvar. O SQL das notificações já foi rodado?" };
  return { ok: true };
}

/** Manda uma notificação de teste só para quem tocou no botão. */
export async function sendTestPush(): Promise<PushResult> {
  const me = await getCurrentProfile();
  if (!me) return { ok: false, error: "Faça login." };
  if (!me.roles.includes("admin")) return { ok: false, error: "Só o admin envia teste." };
  const { notify } = await import("./server");
  await notify(
    { users: [me.id] },
    { title: "Teste da AD Belém 06", body: "As notificações estão chegando neste celular. 🙌", url: "/app", tag: "teste" },
  );
  return { ok: true };
}
