"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type WindowResult = { ok: true } | { ok: false; error: string };

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d/, "Horário inválido.");
const windowSchema = z
  .object({
    weekday: z.number().int().min(0).max(6),
    startTime: time,
    endTime: time,
    slotMinutes: z.number().int().min(15).max(240),
    types: z.array(z.enum(["video", "photo", "meeting"])).min(1, "Escolha pelo menos um tipo."),
  })
  .refine((v) => v.endTime.slice(0, 5) > v.startTime.slice(0, 5), { message: "O fim precisa ser depois do início." });

async function guard() {
  const me = await getCurrentProfile();
  return !!me && hasRole(me.roles, "media");
}

function refresh() {
  revalidatePath("/app/midia/horarios");
  revalidatePath("/app/agendar-midia");
}

export async function addWindow(input: z.input<typeof windowSchema>): Promise<WindowResult> {
  if (!(await guard())) return { ok: false, error: "Somente a equipe de mídia." };
  const p = windowSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Dados inválidos." };
  const supabase = await createClient();
  const { error } = await supabase.from("media_availability").insert({
    weekday: p.data.weekday,
    start_time: p.data.startTime.slice(0, 5),
    end_time: p.data.endTime.slice(0, 5),
    slot_minutes: p.data.slotMinutes,
    booking_types: p.data.types,
  });
  if (error) return { ok: false, error: `Não foi possível salvar (código: ${error.code}).` };
  refresh();
  return { ok: true };
}

export async function setWindowActive(id: string, active: boolean): Promise<WindowResult> {
  if (!(await guard()) || !z.uuid().safeParse(id).success) return { ok: false, error: "Sem permissão." };
  const supabase = await createClient();
  const { error } = await supabase.from("media_availability").update({ is_active: !!active }).eq("id", id);
  if (error) return { ok: false, error: `Não foi possível salvar (código: ${error.code}).` };
  refresh();
  return { ok: true };
}

export async function deleteWindow(id: string): Promise<WindowResult> {
  if (!(await guard()) || !z.uuid().safeParse(id).success) return { ok: false, error: "Sem permissão." };
  const supabase = await createClient();
  const { error } = await supabase.from("media_availability").delete().eq("id", id);
  if (error) return { ok: false, error: `Não foi possível excluir (código: ${error.code}).` };
  refresh();
  return { ok: true };
}
