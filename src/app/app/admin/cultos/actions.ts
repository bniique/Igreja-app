"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { postersPublicPrefix } from "@/app/app/mural/schema";
import { hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { DEPARTMENT_SLUGS } from "@/lib/departments";
import { removePosterIfUnused } from "@/lib/posters";
import { createClient } from "@/lib/supabase/server";

export type ScheduleResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

const scheduleSchema = z.object({
  name: z.string().trim().min(3, "Nome com pelo menos 3 letras.").max(80, "Nome muito longo."),
  department: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || (DEPARTMENT_SLUGS as readonly string[]).includes(v), "Departamento inválido."),
  weekday: z.coerce.number().int().min(0).max(6),
  weekOfMonth: z.coerce.number().int().min(0).max(5).transform((v) => (v === 0 ? null : v)),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Horário inválido."),
  description: z.string().trim().max(500, "Texto muito longo.").optional().transform((v) => (v ? v : null)),
  bannerUrl: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || v.startsWith("/banners/") || v.startsWith(postersPublicPrefix()), "Envie a imagem pelo app."),
  active: z.boolean(),
});

export type ScheduleInput = z.input<typeof scheduleSchema>;

function refresh() {
  revalidatePath("/app/admin/cultos");
  revalidatePath("/app/cultos");
  revalidatePath("/app/mural");
  revalidatePath("/app/louvores");
}

async function isAdmin() {
  const me = await getCurrentProfile();
  return !!me && hasRole(me.roles, "office");
}

export async function saveSchedule(id: string | null, input: ScheduleInput): Promise<ScheduleResult> {
  if (!(await isAdmin())) return { ok: false, error: "Somente a administração." };
  if (id && !z.uuid().safeParse(id).success) return { ok: false, error: "Dados inválidos." };
  const p = scheduleSchema.safeParse(input);
  if (!p.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of p.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, error: "Confira os campos destacados.", fieldErrors };
  }
  const v = p.data;
  const row = {
    name: v.name,
    department: v.department,
    weekday: v.weekday,
    week_of_month: v.weekOfMonth,
    start_time: v.startTime,
    description: v.description,
    banner_url: v.bannerUrl,
    active: v.active,
  };
  const supabase = await createClient();
  let oldBanner: string | null = null;
  let res;
  if (id) {
    const { data: old } = await supabase.from("service_schedules").select("banner_url").eq("id", id).maybeSingle();
    oldBanner = old?.banner_url ?? null;
    res = await supabase.from("service_schedules").update(row).eq("id", id).select("id");
  } else {
    const { data: last } = await supabase.from("service_schedules").select("sort").order("sort", { ascending: false }).limit(1);
    res = await supabase.from("service_schedules").insert({ ...row, sort: (last?.[0]?.sort ?? 0) + 1 }).select("id");
  }
  if (res.error?.code === "23505") return { ok: false, error: "Já existe um culto com esse nome.", fieldErrors: { name: "Nome repetido." } };
  if (res.error || !res.data?.length) {
    console.error("Falha ao salvar culto fixo", res.error);
    return { ok: false, error: `Não foi possível salvar${res.error ? ` (código: ${res.error.code})` : ""}.` };
  }
  if (oldBanner && oldBanner !== v.bannerUrl) await removePosterIfUnused(supabase, oldBanner);
  refresh();
  return { ok: true };
}

export async function deleteSchedule(id: string): Promise<ScheduleResult> {
  if (!(await isAdmin()) || !z.uuid().safeParse(id).success) return { ok: false, error: "Somente a administração." };
  const supabase = await createClient();
  const { data: changes } = await supabase.from("service_banner_changes").select("banner_url").eq("schedule_id", id);
  const { data, error } = await supabase.from("service_schedules").delete().eq("id", id).select("banner_url");
  if (error || !data?.length) return { ok: false, error: "Não foi possível excluir." };
  for (const url of [data[0].banner_url, ...(changes ?? []).map((c) => c.banner_url)]) await removePosterIfUnused(supabase, url);
  refresh();
  return { ok: true };
}
