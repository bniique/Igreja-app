"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { canSeeEverything, hasAnyRole, hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { normalizePhone } from "@/lib/converts";
import { churchToday } from "@/lib/dates";
import { notify } from "@/lib/push/server";
import { createClient } from "@/lib/supabase/server";

export type ConvertResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

const optionalText = (max: number) =>
  z.string().trim().max(max, `Máximo de ${max} caracteres.`).optional().transform((v) => (v ? v : null));

const schema = z.object({
  serviceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."),
  fullName: z.string().trim().min(2, "Informe o nome.").max(120, "Nome muito longo."),
  phone: z
    .string()
    .optional()
    .transform((v) => (v ? normalizePhone(v) : null))
    .refine((v) => v === null || v === "" || /^[0-9]{10,13}$/.test(v), "Telefone com DDD (ex.: 11 98765-4321).")
    .transform((v) => (v ? v : null)),
  decision: z.enum(["accepted", "reconciled"], { error: "Escolha a decisão." }),
  neighborhood: optionalText(80),
  city: optionalText(80),
  wantsVisit: z.boolean(),
  prayerRequest: optionalText(1000),
});

export type ConvertInput = z.input<typeof schema>;

function refresh() {
  revalidatePath("/app/convertidos");
}

export async function createConvert(input: ConvertInput): Promise<ConvertResult> {
  const me = await getCurrentProfile();
  if (!me || !(hasAnyRole(me.roles, ["office", "reception"]) || canSeeEverything(me.roles)))
    return { ok: false, error: "Sem permissão para cadastrar." };
  const p = schema.safeParse(input);
  if (!p.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of p.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, error: "Confira os campos destacados.", fieldErrors };
  }
  const v = p.data;
  if (v.serviceDate > churchToday()) return { ok: false, error: "A data não pode ser no futuro.", fieldErrors: { serviceDate: "Data no futuro." } };
  const supabase = await createClient();
  const { error } = await supabase.from("new_converts").insert({
    service_date: v.serviceDate,
    full_name: v.fullName,
    phone: v.phone,
    decision: v.decision,
    neighborhood: v.neighborhood,
    city: v.city,
    wants_visit: v.wantsVisit,
    prayer_request: v.prayerRequest,
    registered_by: me.id,
  });
  if (error) {
    console.error("Falha ao cadastrar convertido", error);
    return { ok: false, error: `Não foi possível salvar (código: ${error.code}).` };
  }
  await notify(
    { roles: ["office"], exclude: me.id },
    {
      title: v.decision === "reconciled" ? "Nova reconciliação no culto" : "Novo convertido no culto",
      body: `${v.fullName}${v.wantsVisit ? " · quer receber visita" : ""}`,
      url: "/app/convertidos",
    },
  );
  refresh();
  return { ok: true };
}

const followSchema = z.object({
  id: z.uuid(),
  status: z.enum(["new", "following", "integrated", "no_contact"]),
  notes: z.string().max(2000, "Texto muito longo."),
});

export async function updateFollowUp(id: string, status: string, notes: string): Promise<ConvertResult> {
  const me = await getCurrentProfile();
  if (!me || !hasRole(me.roles, "office")) return { ok: false, error: "Somente o administrativo da igreja." };
  const p = followSchema.safeParse({ id, status, notes });
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Dados inválidos." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("new_converts")
    .update({ status: p.data.status, followup_notes: p.data.notes.trim() || null })
    .eq("id", p.data.id)
    .select("id");
  if (error || !data?.length) return { ok: false, error: "Não foi possível salvar." };
  refresh();
  return { ok: true };
}

export async function deleteConvert(id: string): Promise<ConvertResult> {
  const me = await getCurrentProfile();
  if (!me || !hasRole(me.roles, "office") || !z.uuid().safeParse(id).success) return { ok: false, error: "Somente o administrativo." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("new_converts").delete().eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, error: "Não foi possível excluir." };
  refresh();
  return { ok: true };
}
