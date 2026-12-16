"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

import { eventSchema, type AgendaResult, type EventInput } from "./schema";

function parse(input: EventInput) {
  const parsed = eventSchema.safeParse(input);
  if (parsed.success) return { ok: true as const, data: parsed.data };
  const fieldErrors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return { ok: false as const, result: { ok: false as const, error: "Confira os campos destacados.", fieldErrors } };
}

function toRow(v: ReturnType<typeof eventSchema.parse>) {
  return {
    title: v.title,
    department: v.department,
    event_date: v.eventDate,
    shift: v.shift,
    start_time: v.startTime,
    description: v.description,
    visibility: v.visibility,
    visible_to: v.visibility === "departments" ? v.visibleTo : [],
  };
}

function refresh() {
  revalidatePath("/app/agenda");
  revalidatePath("/app/cultos");
  revalidatePath("/app");
}

/** Líder pede uma data (fica aguardando o admin). Admin adiciona já aprovado. */
export async function createEvent(input: EventInput): Promise<AgendaResult> {
  const me = await getCurrentProfile();
  if (!me || !hasRole(me.roles, "leader")) return { ok: false, error: "Somente líderes podem pedir datas." };
  const p = parse(input);
  if (!p.ok) return p.result;
  if (p.data.eventDate < churchToday()) return { ok: false, error: "Escolha uma data de hoje em diante.", fieldErrors: { eventDate: "Data já passou." } };

  const isAdmin = hasRole(me.roles, "admin");
  const supabase = await createClient();
  const { error } = await supabase.from("calendar_events").insert({
    ...toRow(p.data),
    requester_id: me.id,
    status: isAdmin ? "approved" : "requested",
    ...(isAdmin ? { reviewed_by: me.id, reviewed_at: new Date().toISOString() } : {}),
  });
  if (error) {
    console.error("Falha ao pedir data", error);
    return { ok: false, error: `Não foi possível enviar (código: ${error.code}).` };
  }
  refresh();
  return { ok: true };
}

const idSchema = z.uuid();

async function requireAdmin() {
  const me = await getCurrentProfile();
  return me && hasRole(me.roles, "admin") ? me : null;
}

export async function updateEvent(id: string, input: EventInput): Promise<AgendaResult> {
  if (!(await requireAdmin())) return { ok: false, error: "Somente a administração altera eventos." };
  if (!idSchema.safeParse(id).success) return { ok: false, error: "Evento inválido." };
  const p = parse(input);
  if (!p.ok) return p.result;
  const supabase = await createClient();
  const { error } = await supabase.from("calendar_events").update(toRow(p.data)).eq("id", id);
  if (error) {
    console.error("Falha ao editar evento", error);
    return { ok: false, error: `Não foi possível salvar (código: ${error.code}).` };
  }
  refresh();
  return { ok: true };
}

export async function reviewEvent(id: string, decision: "approved" | "rejected", note: string): Promise<AgendaResult> {
  const me = await requireAdmin();
  if (!me) return { ok: false, error: "Somente a administração aprova pedidos." };
  if (!idSchema.safeParse(id).success || !["approved", "rejected"].includes(decision)) return { ok: false, error: "Dados inválidos." };
  const adminNote = note.trim().slice(0, 500) || null;
  const supabase = await createClient();
  const { error } = await supabase
    .from("calendar_events")
    .update({ status: decision, admin_note: adminNote, reviewed_by: me.id, reviewed_at: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    console.error("Falha ao revisar evento", error);
    return { ok: false, error: `Não foi possível salvar (código: ${error.code}).` };
  }
  refresh();
  return { ok: true };
}

export async function deleteEvent(id: string): Promise<AgendaResult> {
  if (!(await requireAdmin())) return { ok: false, error: "Somente a administração exclui eventos." };
  if (!idSchema.safeParse(id).success) return { ok: false, error: "Evento inválido." };
  const supabase = await createClient();
  const { error } = await supabase.from("calendar_events").delete().eq("id", id);
  if (error) {
    console.error("Falha ao excluir evento", error);
    return { ok: false, error: `Não foi possível excluir (código: ${error.code}).` };
  }
  refresh();
  return { ok: true };
}
