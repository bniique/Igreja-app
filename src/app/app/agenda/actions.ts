"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";
import { notify } from "@/lib/push/server";
import { loadOccurrences } from "@/lib/services-data";
import { SHIFT_LABELS, shiftOfTime } from "@/lib/agenda";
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

/** Se o evento bate dia+turno com outro evento ou culto fixo, avisa a mídia (quem cuida dos choques). */
async function warnClash(supabase: Awaited<ReturnType<typeof createClient>>, id: string, v: ReturnType<typeof eventSchema.parse>, actor: string) {
  const [{ data: n }, services] = await Promise.all([
    supabase.rpc("calendar_clash_count", { _event_id: id }),
    loadOccurrences(v.eventDate, v.eventDate),
  ]);
  const fixed = services.ok
    ? services.occurrences.filter((s) => !s.cancelled && s.date === v.eventDate && shiftOfTime(s.schedule.start_time) === v.shift).length
    : 0;
  const total = (typeof n === "number" ? n : 0) + fixed;
  if (total === 0) return;
  const [y, m, d] = v.eventDate.split("-");
  await notify(
    { roles: ["media"], exclude: actor },
    {
      title: "Choque de datas na agenda",
      body: `${v.title} (${d}/${m}/${y}, ${SHIFT_LABELS[v.shift].toLowerCase()}) bate com ${total} ${total === 1 ? "outro compromisso" : "outros compromissos"}.`,
      url: "/app/cultos",
    },
  );
}

function refresh() {
  revalidatePath("/app/cultos");
  revalidatePath("/app");
  revalidatePath("/app/cultos");
  revalidatePath("/app");
}

/** Líder marca o evento direto na agenda (sem aprovação). */
export async function createEvent(input: EventInput): Promise<AgendaResult> {
  const me = await getCurrentProfile();
  if (!me || !hasRole(me.roles, "leader")) return { ok: false, error: "Somente líderes podem marcar eventos." };
  const p = parse(input);
  if (!p.ok) return p.result;
  if (p.data.eventDate < churchToday()) return { ok: false, error: "Escolha uma data de hoje em diante.", fieldErrors: { eventDate: "Data já passou." } };

  const supabase = await createClient();
  const { data: created, error } = await supabase
    .from("calendar_events")
    .insert({ ...toRow(p.data), requester_id: me.id, status: "approved" })
    .select("id")
    .single();
  if (error) {
    console.error("Falha ao pedir data", error);
    return { ok: false, error: `Não foi possível enviar (código: ${error.code}).` };
  }
  await warnClash(supabase, created.id as string, p.data, me.id);
  refresh();
  return { ok: true };
}

const idSchema = z.uuid();

/** Admin pode tudo; o líder só mexe no evento que ele mesmo criou. (O banco confere de novo.) */
async function canChange(id: string) {
  const me = await getCurrentProfile();
  if (!me || !idSchema.safeParse(id).success) return false;
  if (hasRole(me.roles, "media")) return true;
  if (!hasRole(me.roles, "leader")) return false;
  const supabase = await createClient();
  const { data } = await supabase.from("calendar_events").select("requester_id").eq("id", id).maybeSingle<{ requester_id: string }>();
  return data?.requester_id === me.id;
}

export async function updateEvent(id: string, input: EventInput): Promise<AgendaResult> {
  if (!(await canChange(id))) return { ok: false, error: "Você só pode alterar eventos criados por você." };
  const p = parse(input);
  if (!p.ok) return p.result;
  const supabase = await createClient();
  const { data, error } = await supabase.from("calendar_events").update(toRow(p.data)).eq("id", id).select("id");
  if (error || !data?.length) {
    if (error) console.error("Falha ao editar evento", error);
    return { ok: false, error: `Não foi possível salvar${error ? ` (código: ${error.code})` : ""}.` };
  }
  const me = await getCurrentProfile();
  if (me) await warnClash(supabase, id, p.data, me.id);
  refresh();
  return { ok: true };
}

export async function deleteEvent(id: string): Promise<AgendaResult> {
  if (!(await canChange(id))) return { ok: false, error: "Você só pode excluir eventos criados por você." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("calendar_events").delete().eq("id", id).select("id");
  if (error || !data?.length) {
    if (error) console.error("Falha ao excluir evento", error);
    return { ok: false, error: `Não foi possível excluir${error ? ` (código: ${error.code})` : ""}.` };
  }
  refresh();
  return { ok: true };
}
