"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { notify } from "@/lib/push/server";
import { createClient } from "@/lib/supabase/server";

export type BookingResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

const bookingSchema = z
  .object({
    type: z.enum(["video", "photo", "meeting"], { error: "Escolha o tipo." }),
    startsAt: z.iso.datetime({ offset: true, error: "Escolha um horário." }),
    endsAt: z.iso.datetime({ offset: true }),
    department: z.string().trim().min(2, "Informe o departamento.").max(60),
    purpose: z.string().trim().min(5, "Conte em poucas palavras o objetivo.").max(300, "Texto muito longo."),
  })
  .refine((v) => new Date(v.endsAt) > new Date(v.startsAt), { path: ["startsAt"], message: "Horário inválido." });

export type BookingInput = z.input<typeof bookingSchema>;

function refresh() {
  revalidatePath("/app/agendar-midia");
  revalidatePath("/app/midia/agendamentos");
}

export async function createBooking(input: BookingInput): Promise<BookingResult> {
  const me = await getCurrentProfile();
  if (!me || !hasRole(me.roles, "leader")) return { ok: false, error: "Somente líderes podem agendar com a mídia." };
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, error: "Confira os campos destacados.", fieldErrors };
  }
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("media_bookings").insert({
    booking_type: v.type,
    starts_at: v.startsAt,
    ends_at: v.endsAt,
    department: v.department,
    purpose: v.purpose,
    requester_id: me.id,
  });
  if (error) {
    console.error("Falha ao agendar", error);
    if (error.code === "23P01") return { ok: false, error: "Alguém acabou de reservar esse horário. Escolha outro." };
    if (error.code === "23514") return { ok: false, error: "Esse horário não está mais disponível. Escolha outro." };
    return { ok: false, error: `Não foi possível agendar (código: ${error.code}).` };
  }
  const when = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(v.startsAt));
  await notify(
    { roles: ["media"], exclude: me.id },
    { title: "Novo agendamento com a mídia", body: `${when} · ${v.purpose.slice(0, 100)}`, url: "/app/midia/agendamentos" },
  );
  refresh();
  return { ok: true };
}

export async function cancelBooking(id: string): Promise<BookingResult> {
  const me = await getCurrentProfile();
  if (!me || !z.uuid().safeParse(id).success) return { ok: false, error: "Agendamento inválido." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("media_bookings").update({ status: "cancelled" }).eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, error: "Não foi possível cancelar." };
  refresh();
  return { ok: true };
}
