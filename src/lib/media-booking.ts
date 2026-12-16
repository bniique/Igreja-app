import { addDays } from "@/lib/services";
import type { BookingType, MediaAvailability } from "@/types/database";

export const BOOKING_LABELS: Record<BookingType, string> = {
  video: "Gravação de vídeo/chamada",
  photo: "Sessão de fotos",
  meeting: "Reunião de alinhamento",
};

export const BOOKING_TYPES = Object.keys(BOOKING_LABELS) as BookingType[];

/** São Paulo não tem horário de verão desde 2019: offset fixo. */
const SP_OFFSET = "-03:00";

export function toInstant(date: string, hhmm: string) {
  return new Date(`${date}T${hhmm}:00${SP_OFFSET}`).toISOString();
}

function toMinutes(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function fromMinutes(min: number) {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export type Slot = { start: string; end: string; label: string };
export type DaySlots = { date: string; slots: Slot[] };

/** Horários livres para um tipo de agendamento nos próximos `days` dias. */
export function availableSlots(
  windows: MediaAvailability[],
  busy: { starts_at: string; ends_at: string }[],
  type: BookingType,
  today: string,
  days: number,
  now: Date,
): DaySlots[] {
  const busyRanges = busy.map((b) => [new Date(b.starts_at).getTime(), new Date(b.ends_at).getTime()] as const);
  const minStart = now.getTime() + 60 * 60 * 1000; // pelo menos 1h de antecedência
  const result: DaySlots[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(today, i);
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    const seen = new Map<string, Slot>();
    for (const w of windows) {
      if (!w.is_active || w.weekday !== weekday || !w.booking_types.includes(type)) continue;
      const end = toMinutes(w.end_time);
      for (let t = toMinutes(w.start_time); t + w.slot_minutes <= end; t += w.slot_minutes) {
        const start = toInstant(date, fromMinutes(t));
        const finish = toInstant(date, fromMinutes(t + w.slot_minutes));
        const s = new Date(start).getTime();
        const e = new Date(finish).getTime();
        if (s < minStart) continue;
        if (busyRanges.some(([bs, be]) => s < be && e > bs)) continue;
        seen.set(start, { start, end: finish, label: `${fromMinutes(t)} – ${fromMinutes(t + w.slot_minutes)}` });
      }
    }
    const slots = [...seen.values()].sort((a, b) => a.start.localeCompare(b.start));
    if (slots.length) result.push({ date, slots });
  }
  return result;
}
