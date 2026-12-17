"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { LEAD_DAYS } from "@/lib/briefing";
import { hasAnyRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";
import { addDays } from "@/lib/services";
import { getDepartment } from "@/lib/departments";
import { notify } from "@/lib/push/server";
import { createClient } from "@/lib/supabase/server";
import type { MediaFormat } from "@/types/database";

import { briefingSchema, type BriefingInput, type BriefingResult } from "./schema";

function refresh() {
  revalidatePath("/app/briefing");
  revalidatePath("/app");
  revalidatePath("/app/midia");
}

export async function createBriefing(input: BriefingInput): Promise<BriefingResult> {
  const me = await getCurrentProfile();
  if (!me || !hasAnyRole(me.roles, ["leader", "office"])) return { ok: false, error: "Somente líderes e o administrativo fazem pedidos à mídia." };

  const parsed = briefingSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, error: "Confira os campos destacados.", fieldErrors };
  }
  const v = parsed.data;
  const today = churchToday();
  if (v.eventDate < today) return { ok: false, error: "A data do evento já passou.", fieldErrors: { eventDate: "Data já passou." } };
  // festividade com menos de LEAD_DAYS dias entra como urgente (o banco também calcula); evento não
  const isUrgent = v.kind === "festividade" && v.eventDate < addDays(today, LEAD_DAYS);

  const supabase = await createClient();
  const { error } = await supabase.from("media_requests").insert({
    kind: v.kind,
    department: v.department,
    event_name: v.eventName,
    location: v.location,
    publish_on_mural: v.publishOnMural,
    read_on_pulpit: v.readOnPulpit,
    event_date: v.eventDate,
    event_time: v.eventTime.slice(0, 5),
    theme: v.theme,
    verse: v.verse,
    confirmed_names: v.confirmedNames,
    formats: v.formats as MediaFormat[],
    notes: v.notes,
    is_urgent: isUrgent,
    requester_id: me.id,
  });
  if (error) {
    console.error("Falha ao enviar briefing", error);
    return { ok: false, error: `Não foi possível enviar (código: ${error.code}).` };
  }
  await notify(
    { roles: ["media"], exclude: me.id },
    {
      title: `${isUrgent ? "Urgente: " : ""}novo pedido de ${v.kind === "festividade" ? "festividade" : "evento"}`,
      body: `${v.eventName} · ${getDepartment(v.department)?.name ?? v.department}`,
      url: "/app/midia",
    },
  );
  refresh();
  return { ok: true };
}

const idSchema = z.uuid();

/** O líder cancela enquanto o pedido ainda está em "Briefing". */
export async function cancelBriefing(id: string): Promise<BriefingResult> {
  const me = await getCurrentProfile();
  if (!me || !idSchema.safeParse(id).success) return { ok: false, error: "Pedido inválido." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("media_requests").delete().eq("id", id).eq("requester_id", me.id).eq("status", "briefing").select("id");
  if (error || !data?.length) return { ok: false, error: "Só dá para cancelar enquanto o pedido ainda não entrou em produção." };
  refresh();
  return { ok: true };
}

/** O líder aprova a prévia ou pede ajustes (volta para "Em Produção"). */
export async function reviewPreview(id: string, approved: boolean, feedback: string): Promise<BriefingResult> {
  if (!idSchema.safeParse(id).success) return { ok: false, error: "Pedido inválido." };
  const text = feedback.trim().slice(0, 1000);
  if (!approved && text.length < 3) return { ok: false, error: "Diga o que precisa ajustar." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("review_media_preview", { _request_id: id, _approved: approved, _feedback: text || null });
  if (error) {
    console.error("Falha ao revisar prévia", error);
    return { ok: false, error: "Não foi possível enviar sua resposta. Atualize a página e tente de novo." };
  }
  const { data: row } = await supabase.from("media_requests").select("event_name, requester_id").eq("id", id).maybeSingle();
  await notify(
    { roles: ["media"], exclude: row?.requester_id },
    {
      title: approved ? "Arte aprovada pelo líder" : "Líder pediu ajustes na arte",
      body: `${row?.event_name ?? "Pedido"}${!approved && text ? `: ${text.slice(0, 120)}` : ""}`,
      url: "/app/midia",
    },
  );
  refresh();
  return { ok: true };
}
