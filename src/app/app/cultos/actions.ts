"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { postersPublicPrefix } from "@/app/app/mural/schema";
import { hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { removePosterIfUnused } from "@/lib/posters";
import { createClient } from "@/lib/supabase/server";

export type CultoResult = { ok: true } | { ok: false; error: string };

const base = z.object({
  scheduleId: z.uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."),
});

const changeSchema = base.extend({
  mode: z.enum(["dia", "daqui"]),
  bannerUrl: z
    .string()
    .refine((v) => v.startsWith(postersPublicPrefix()), "Envie a imagem pelo app."),
});

async function guard() {
  const me = await getCurrentProfile();
  return !!me && hasRole(me.roles, "media");
}

function refresh() {
  revalidatePath("/app/cultos");
  revalidatePath("/app/mural");
}

/** Troca o banner: só neste dia, ou deste dia em diante. */
export async function changeBanner(input: z.input<typeof changeSchema>): Promise<CultoResult> {
  if (!(await guard())) return { ok: false, error: "Somente a equipe de mídia pode trocar banners." };
  const parsed = changeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const { scheduleId, date, mode, bannerUrl } = parsed.data;
  const onlyThatDay = mode === "dia";

  const supabase = await createClient();
  const { data: old } = await supabase
    .from("service_banner_changes")
    .select("banner_url")
    .eq("schedule_id", scheduleId)
    .eq("starts_on", date)
    .eq("only_that_day", onlyThatDay)
    .maybeSingle<{ banner_url: string | null }>();

  const { error } = await supabase.from("service_banner_changes").upsert(
    { schedule_id: scheduleId, starts_on: date, only_that_day: onlyThatDay, banner_url: bannerUrl, cancelled: false },
    { onConflict: "schedule_id,starts_on,only_that_day" },
  );
  if (error) {
    console.error("Falha ao trocar banner", error);
    return { ok: false, error: `Não foi possível salvar (código: ${error.code}).` };
  }
  if (old?.banner_url && old.banner_url !== bannerUrl) await removePosterIfUnused(supabase, old.banner_url);
  refresh();
  return { ok: true };
}

/** Marca que não haverá este culto neste dia. */
export async function cancelService(input: z.input<typeof base>): Promise<CultoResult> {
  if (!(await guard())) return { ok: false, error: "Sem permissão." };
  const parsed = base.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dados inválidos." };
  const { scheduleId, date } = parsed.data;

  const supabase = await createClient();
  const { data: old } = await supabase
    .from("service_banner_changes")
    .select("banner_url")
    .eq("schedule_id", scheduleId)
    .eq("starts_on", date)
    .eq("only_that_day", true)
    .maybeSingle<{ banner_url: string | null }>();
  const { error } = await supabase.from("service_banner_changes").upsert(
    { schedule_id: scheduleId, starts_on: date, only_that_day: true, banner_url: null, cancelled: true },
    { onConflict: "schedule_id,starts_on,only_that_day" },
  );
  if (error) {
    console.error("Falha ao cancelar culto", error);
    return { ok: false, error: `Não foi possível salvar (código: ${error.code}).` };
  }
  await removePosterIfUnused(supabase, old?.banner_url);
  refresh();
  return { ok: true };
}

/** Desfaz uma troca (ou um cancelamento). */
export async function undoChange(changeId: string): Promise<CultoResult> {
  if (!(await guard())) return { ok: false, error: "Sem permissão." };
  if (!z.uuid().safeParse(changeId).success) return { ok: false, error: "Dados inválidos." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("service_banner_changes")
    .delete()
    .eq("id", changeId)
    .select("banner_url")
    .maybeSingle<{ banner_url: string | null }>();
  if (error) {
    console.error("Falha ao desfazer troca", error);
    return { ok: false, error: `Não foi possível desfazer (código: ${error.code}).` };
  }
  await removePosterIfUnused(supabase, data?.banner_url);
  refresh();
  return { ok: true };
}
