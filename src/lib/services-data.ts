import "server-only";

import { listOccurrences } from "@/lib/services";
import { createClient } from "@/lib/supabase/server";
import type { ServiceBannerChange, ServiceSchedule } from "@/types/database";

/** Cultos entre duas datas (inclusive), com o banner de cada dia já resolvido. */
export async function loadOccurrences(from: string, to: string) {
  const supabase = await createClient();
  const [schedulesRes, changesRes] = await Promise.all([
    supabase.from("service_schedules").select("*").eq("active", true).order("sort"),
    supabase.from("service_banner_changes").select("*").lte("starts_on", to),
  ]);
  const error = schedulesRes.error ?? changesRes.error;
  if (error) return { ok: false as const, code: error.code };
  return {
    ok: true as const,
    occurrences: listOccurrences(
      (schedulesRes.data ?? []) as ServiceSchedule[],
      (changesRes.data ?? []) as ServiceBannerChange[],
      from,
      to,
    ),
  };
}
