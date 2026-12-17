"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { REQUEST_CATEGORIES } from "@/lib/admin-requests";
import { hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { notify } from "@/lib/push/server";
import { createClient } from "@/lib/supabase/server";

export type SolicitacaoResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

const requestSchema = z.object({
  department: z.string().trim().min(2, "Informe o departamento.").max(60),
  category: z.enum(REQUEST_CATEGORIES, { error: "Escolha o tipo." }),
  title: z.string().trim().min(3, "Dê um título curto.").max(120, "Título muito longo."),
  details: z.string().trim().min(10, "Explique o pedido (mínimo 10 letras).").max(2000, "Texto muito longo."),
  requestedDate: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Data inválida."),
});

export type RequestInput = z.input<typeof requestSchema>;

function refresh() {
  revalidatePath("/app/secretaria");
  revalidatePath("/app");
}

export async function createRequest(input: RequestInput): Promise<SolicitacaoResult> {
  const me = await getCurrentProfile();
  if (!me || !hasRole(me.roles, "leader")) return { ok: false, error: "Somente líderes abrem solicitações." };
  const p = requestSchema.safeParse(input);
  if (!p.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of p.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, error: "Confira os campos destacados.", fieldErrors };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("admin_requests").insert({
    department: p.data.department,
    category: p.data.category,
    title: p.data.title,
    details: p.data.details,
    requested_date: p.data.requestedDate,
    requester_id: me.id,
  });
  if (error) {
    console.error("Falha ao abrir solicitação", error);
    return { ok: false, error: `Não foi possível enviar (código: ${error.code}).` };
  }
  await notify(
    { roles: ["office"], exclude: me.id },
    { title: `Nova solicitação: ${p.data.category}`, body: p.data.title, url: "/app/secretaria?aba=solicitacoes" },
  );
  refresh();
  return { ok: true };
}

const idSchema = z.uuid();
const statusSchema = z.enum(["pending", "approved", "rejected", "completed"]);

/** Admin muda a situação; a observação entra no histórico (trigger do banco). */
export async function setRequestStatus(id: string, status: string, note: string): Promise<SolicitacaoResult> {
  const me = await getCurrentProfile();
  if (!me || !hasRole(me.roles, "office")) return { ok: false, error: "Somente o administrativo da igreja." };
  const st = statusSchema.safeParse(status);
  if (!idSchema.safeParse(id).success || !st.success) return { ok: false, error: "Dados inválidos." };
  const text = note.trim().slice(0, 1000) || null;
  if (st.data === "rejected" && !text) return { ok: false, error: "Explique o motivo da recusa." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("admin_requests")
    .update({ status: st.data, admin_notes: text })
    .eq("id", id)
    .select("id, requester_id, title");
  if (error || !data?.length) return { ok: false, error: `Não foi possível salvar${error ? ` (código: ${error.code})` : ""}.` };
  const titles = { approved: "Solicitação aprovada", rejected: "Solicitação recusada", completed: "Solicitação concluída" } as const;
  if (st.data !== "pending") {
    const row = data[0] as { requester_id: string; title: string };
    await notify(
      { users: [row.requester_id], exclude: me.id },
      { title: titles[st.data], body: `${row.title}${text ? `: ${text.slice(0, 100)}` : ""}`, url: "/app/secretaria?aba=solicitacoes" },
    );
  }
  refresh();
  return { ok: true };
}

export async function addComment(id: string, note: string): Promise<SolicitacaoResult> {
  const me = await getCurrentProfile();
  const text = note.trim();
  if (!me || !idSchema.safeParse(id).success) return { ok: false, error: "Dados inválidos." };
  if (text.length < 2) return { ok: false, error: "Escreva a mensagem." };
  const supabase = await createClient();
  const { error } = await supabase.from("admin_request_notes").insert({ request_id: id, note: text.slice(0, 1000), author_id: me.id });
  if (error) return { ok: false, error: "Não foi possível enviar a mensagem." };
  // quem pediu comentou → avisa o administrativo; o administrativo comentou → avisa quem pediu
  const { data: req } = await supabase.from("admin_requests").select("requester_id, title").eq("id", id).maybeSingle();
  if (req) {
    const fromRequester = req.requester_id === me.id;
    await notify(fromRequester ? { roles: ["office"], exclude: me.id } : { users: [req.requester_id], exclude: me.id }, {
      title: fromRequester ? "Nova mensagem numa solicitação" : "Resposta na sua solicitação",
      body: `${req.title}: ${text.slice(0, 100)}`,
      url: "/app/secretaria?aba=solicitacoes",
    });
  }
  refresh();
  return { ok: true };
}

export async function cancelRequest(id: string): Promise<SolicitacaoResult> {
  const me = await getCurrentProfile();
  if (!me || !idSchema.safeParse(id).success) return { ok: false, error: "Dados inválidos." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("admin_requests").delete().eq("id", id).eq("requester_id", me.id).eq("status", "pending").select("id");
  if (error || !data?.length) return { ok: false, error: "Só dá para cancelar enquanto estiver pendente." };
  refresh();
  return { ok: true };
}
