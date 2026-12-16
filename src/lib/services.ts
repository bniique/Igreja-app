import type { ServiceBannerChange, ServiceSchedule } from "@/types/database";

export const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"] as const;

export type ServiceOccurrence = {
  key: string;
  schedule: ServiceSchedule;
  date: string; // YYYY-MM-DD
  bannerUrl: string | null;
  cancelled: boolean;
  /** troca que vale só neste dia (ou cancelamento) */
  dayChange: ServiceBannerChange | null;
  /** troca "daqui pra frente" em vigor nesta data */
  permanentChange: ServiceBannerChange | null;
};

function toDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`);
}

export function addDays(iso: string, days: number) {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "3º sábado do mês" etc. */
export function describeRecurrence(s: Pick<ServiceSchedule, "weekday" | "week_of_month">) {
  const day = WEEKDAYS[s.weekday];
  const fem = s.weekday === 0 || s.weekday === 6 ? "o" : "a"; // "todo domingo/sábado", "toda terça"
  if (!s.week_of_month) return `Tod${fem} ${day}`;
  return `${s.week_of_month}º ${day} do mês`;
}

/** Datas em que cada culto acontece entre `from` e `to` (inclusive), já com o banner que vale em cada dia. */
export function listOccurrences(
  schedules: ServiceSchedule[],
  changes: ServiceBannerChange[],
  from: string,
  to: string,
): ServiceOccurrence[] {
  const result: ServiceOccurrence[] = [];
  const active = [...schedules].filter((s) => s.active).sort((a, b) => a.start_time.localeCompare(b.start_time) || a.sort - b.sort);
  const permanents = changes
    .filter((c) => !c.only_that_day)
    .sort((a, b) => b.starts_on.localeCompare(a.starts_on)); // mais recente primeiro

  for (let date = from; date <= to; date = addDays(date, 1)) {
    const d = toDate(date);
    const weekday = d.getUTCDay();
    const nth = Math.ceil(d.getUTCDate() / 7);
    for (const s of active) {
      if (s.weekday !== weekday) continue;
      if (s.week_of_month && s.week_of_month !== nth) continue;
      const dayChange = changes.find((c) => c.schedule_id === s.id && c.only_that_day && c.starts_on === date) ?? null;
      const permanentChange = permanents.find((c) => c.schedule_id === s.id && c.starts_on <= date) ?? null;
      result.push({
        key: `${s.id}:${date}`,
        schedule: s,
        date,
        bannerUrl: dayChange?.banner_url ?? permanentChange?.banner_url ?? s.banner_url,
        cancelled: dayChange?.cancelled ?? false,
        dayChange,
        permanentChange,
      });
    }
  }
  return result;
}
