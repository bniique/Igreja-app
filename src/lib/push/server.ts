import "server-only";

import { createHash } from "node:crypto";
import { after } from "next/server";
import webpush from "web-push";

import { createClient } from "@/lib/supabase/server";
import type { AppRole } from "@/types/database";

import { PUSH_TOKEN_PREFIX, type PushMessage } from "./shared";

type Server = Awaited<ReturnType<typeof createClient>>;

/** Chave privada VAPID: só existe na Vercel (variável VAPID_PRIVATE_KEY). */
function privateKey() {
  const k = process.env.VAPID_PRIVATE_KEY?.trim();
  return k && /^[A-Za-z0-9_-]{40,50}$/.test(k) ? k : null;
}

export function pushToken(priv: string) {
  return createHash("sha256").update(PUSH_TOKEN_PREFIX + priv).digest("hex");
}

/** A chave da Vercel bate com a que o admin cadastrou? */
export async function pushServerStatus(supabase: Server): Promise<"sem-chave" | "chave-diferente" | "ok"> {
  const priv = privateKey();
  if (!priv) return "sem-chave";
  const { data } = await supabase.rpc("push_token_ok", { _token: pushToken(priv) });
  return data === true ? "ok" : "chave-diferente";
}

type Target = { endpoint: string; p256dh: string; auth: string };
type Db = { rpc: Server["rpc"] };

/** Entrega uma mensagem a cada aparelho; aparelho que não existe mais (404/410) é esquecido. */
export async function deliver(db: Db, token: string, publicKey: string, targets: Target[], msg: PushMessage) {
  const priv = privateKey();
  if (!priv || !targets.length) return;
  webpush.setVapidDetails("https://igreja-app-seven-pi.vercel.app", publicKey, priv);
  const payload = JSON.stringify(msg);
  await Promise.all(
    targets.map(async (t) => {
      try {
        await webpush.sendNotification({ endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } }, payload, {
          TTL: 60 * 60 * 24,
          urgency: "normal",
        });
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.rpc("push_forget", { _token: token, _endpoint: t.endpoint });
        else console.error("Notificação: falha no envio", code);
      }
    }),
  );
}

/** Token de envio (null sem a chave na Vercel). */
export function serverPushToken() {
  const priv = privateKey();
  return priv ? pushToken(priv) : null;
}

async function send(supabase: Server, to: { roles?: AppRole[]; users?: (string | null | undefined)[]; exclude?: string | null }, msg: PushMessage) {
  const token = serverPushToken();
  if (!token) return;
  const users = (to.users ?? []).filter((u): u is string => !!u);
  const [{ data: pub }, { data: targets, error }] = await Promise.all([
    supabase.rpc("push_public_key"),
    supabase.rpc("push_targets", { _token: token, _roles: to.roles ?? [], _users: users, _exclude: to.exclude ?? null }),
  ]);
  if (error || !pub || !targets?.length) {
    if (error) console.error("Notificação: falha ao buscar aparelhos", error.message);
    return;
  }
  await deliver(supabase, token, pub as string, targets as Target[], msg);
}

/**
 * Avisa no celular quem tem as roles (ex.: toda a mídia) e/ou usuários específicos,
 * depois que a resposta já foi enviada (não atrasa quem fez a ação). Nunca avisa quem fez a ação.
 * Sem a chave na Vercel, não faz nada.
 */
export async function notify(
  to: { roles?: AppRole[]; users?: (string | null | undefined)[]; exclude?: string | null },
  msg: PushMessage,
) {
  if (!privateKey()) return;
  const supabase = await createClient();
  after(async () => {
    try {
      await send(supabase, to, msg);
    } catch (e) {
      console.error("Notificação: erro", e);
    }
  });
}
