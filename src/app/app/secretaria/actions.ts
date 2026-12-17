"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { normalizePhone } from "@/lib/converts";
import { SECRETARY_TOPICS } from "@/lib/secretary";
import { notify } from "@/lib/push/server";
import { createClient } from "@/lib/supabase/server";

export type SecretariaResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

const schema = z.object({
  fullName: z.string().trim().min(2, "Informe seu nome.").max(120, "Nome muito longo."),
  phone: z
    .string()
    .transform((v) => normalizePhone(v))
    .refine((v) => /^[0-9]{10,13}$/.test(v), "Telefone com DDD é obrigatório (ex.: 11 98765-4321)."),
  topic: z.enum(SECRETARY_TOPICS, { error: "Escolha o assunto." }),
  message: z.string().trim().min(5, "Escreva sua mensagem.").max(2000, "Mensagem muito longa."),
});

export type SecretariaInput = z.input<typeof schema>;

function refresh() {
  revalidatePath("/app/secretaria");
  revalidatePath("/app");
}

export async function sendSecretaryMessage(input: SecretariaInput): Promise<SecretariaResult> {
  const me = await getCurrentProfile();
  if (!me) return { ok: false, error: "Entre no app para enviar." };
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
  const { error } = await supabase.from("secretary_messages").insert({
    requester_id: me.id,
    full_name: p.data.fullName,
    phone: p.data.phone,
    topic: p.data.topic,
    message: p.data.message,
  });
  if (error) {
    console.error("Falha ao enviar para a secretaria", error);
    return { ok: false, error: `Não foi possível enviar (código: ${error.code}).` };
  }
  // guarda o telefone (e o nome, se estava vazio) para a próxima vez
  const profileUpdate: { phone: string; full_name?: string } = { phone: p.data.phone };
  if (!me.full_name.trim()) profileUpdate.full_name = p.data.fullName;
  await supabase.from("profiles").update(profileUpdate).eq("id", me.id);
  await notify(
    { roles: ["office"], exclude: me.id },
    { title: `Fale com a Secretaria: ${p.data.topic}`, body: `${p.data.fullName} mandou uma mensagem. Toque para ler.`, url: "/app/secretaria" },
  );
  refresh();
  return { ok: true };
}

const replySchema = z.object({
  id: z.uuid(),
  reply: z.string().trim().max(2000, "Resposta muito longa."),
  status: z.enum(["open", "answered", "closed"]),
});

export async function replySecretaryMessage(id: string, reply: string, status: string): Promise<SecretariaResult> {
  const me = await getCurrentProfile();
  if (!me || !hasRole(me.roles, "office")) return { ok: false, error: "Somente o administrativo da igreja." };
  const p = replySchema.safeParse({ id, reply, status });
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Dados inválidos." };
  if (p.data.status === "answered" && !p.data.reply) return { ok: false, error: "Escreva a resposta." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("secretary_messages")
    .update({
      reply: p.data.reply || null,
      status: p.data.status,
      replied_by: p.data.reply ? me.id : null,
      replied_at: p.data.reply ? new Date().toISOString() : null,
    })
    .eq("id", p.data.id)
    .select("id, requester_id, topic");
  if (error || !data?.length) return { ok: false, error: "Não foi possível salvar." };
  if (p.data.status === "answered" && p.data.reply) {
    const row = data[0] as { requester_id: string | null; topic: string };
    await notify(
      { users: [row.requester_id], exclude: me.id },
      { title: "A Secretaria respondeu", body: `${row.topic}: ${p.data.reply.slice(0, 120)}`, url: "/app/secretaria" },
    );
  }
  refresh();
  return { ok: true };
}

export async function deleteSecretaryMessage(id: string): Promise<SecretariaResult> {
  const me = await getCurrentProfile();
  if (!me || !z.uuid().safeParse(id).success) return { ok: false, error: "Dados inválidos." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("secretary_messages").delete().eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, error: "Só dá para apagar enquanto não foi respondida." };
  refresh();
  return { ok: true };
}
