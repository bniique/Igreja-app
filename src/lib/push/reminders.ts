import "server-only";

import { createClient } from "@supabase/supabase-js";

import { getDepartment } from "@/lib/departments";
import { getSupabaseEnv } from "@/lib/supabase/env";

import { deliver, serverPushToken } from "./server";
import type { PushMessage } from "./shared";

type Target = { endpoint: string; p256dh: string; auth: string };
type Item =
  | { kind: "louvores"; department: string; label: string; time: string | null; targets: Target[] }
  | { kind: "festa"; id: string; label: string; department: string | null; time: string | null; targets: Target[] }
  | { kind: "midia"; count: number; urgent: number; label: string | null; date: string | null; targets: Target[] };

function deptName(slug: string | null) {
  if (!slug) return null;
  return getDepartment(slug)?.name ?? slug.toUpperCase();
}

function hhmm(time: string | null) {
  return time ? time.slice(0, 5) : null;
}

function ddmm(date: string | null) {
  return date ? `${date.slice(8, 10)}/${date.slice(5, 7)}` : null;
}

/** Texto de cada lembrete. */
export function reminderMessage(item: Item): PushMessage {
  if (item.kind === "louvores") {
    const at = hhmm(item.time);
    return {
      title: "Faltam os louvores de amanhã",
      body: `${deptName(item.department)}: ${item.label}${at ? ` às ${at}` : ""}. Envie a lista de louvores pelo app.`,
      url: "/app/louvores",
      tag: `louvores-${item.department}`,
    };
  }
  if (item.kind === "festa") {
    const dept = deptName(item.department);
    const at = hhmm(item.time);
    return {
      title: dept ? `Amanhã tem festividade da ${dept}!` : "Amanhã tem festividade!",
      body: `${item.label}${at ? ` · às ${at}` : ""}. Contamos com você!`,
      url: "/app/mural",
      tag: `festa-${item.id}`,
    };
  }
  const n = item.count;
  const urgent = item.urgent ? ` (${item.urgent} urgente${item.urgent > 1 ? "s" : ""})` : "";
  const next = item.label ? ` O mais próximo: ${item.label}${item.date ? ` em ${ddmm(item.date)}` : ""}.` : "";
  return {
    title: n > 1 ? `${n} pedidos esperando a mídia` : "1 pedido esperando a mídia",
    body: `Tem arte parada${urgent}.${next}`,
    url: "/app/midia",
    tag: "midia-parados",
  };
}

/** Roda uma vez por dia (tarefa agendada da Vercel). Cada lembrete sai uma vez só. */
export async function sendDailyReminders() {
  const token = serverPushToken();
  if (!token) return { ok: false as const, error: "sem chave" };
  const { url, key } = getSupabaseEnv();
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.rpc("push_daily_reminders", { _token: token });
  if (error) return { ok: false as const, error: error.message };
  const { public_key: publicKey, items } = data as { public_key: string | null; items: Item[] };
  if (!publicKey) return { ok: false as const, error: "não configurado" };
  for (const item of items) {
    await deliver(db, token, publicKey, item.targets, reminderMessage(item));
  }
  return { ok: true as const, sent: items.map((i) => ({ kind: i.kind, devices: i.targets.length })) };
}
