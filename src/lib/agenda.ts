import { getDepartment } from "@/lib/departments";
import type { ServiceOccurrence } from "@/lib/services";
import type { CalendarEvent, DayShift } from "@/types/database";

export const SHIFT_LABELS: Record<DayShift, string> = { manha: "Manhã", tarde: "Tarde", noite: "Noite" };

/** Turno de um horário "HH:MM[:SS]": antes de 12h manhã, antes de 18h tarde, depois noite. */
export function shiftOfTime(time: string): DayShift {
  const h = Number(time.slice(0, 2));
  return h < 12 ? "manha" : h < 18 ? "tarde" : "noite";
}

export type EventWithRequester = CalendarEvent & { requester?: { full_name: string } | null };

/** Avisos de choque (mesmo dia e turno) com outros eventos e com os cultos fixos. Só para o admin/pastor. */
export function conflictsFor(event: CalendarEvent, events: CalendarEvent[], services: ServiceOccurrence[]) {
  const msgs: string[] = [];
  for (const other of events) {
    if (other.id === event.id || other.status === "rejected") continue;
    if (other.event_date === event.event_date && other.shift === event.shift) {
      msgs.push(`${other.title} (${getDepartment(other.department)?.name ?? other.department})`);
    }
  }
  for (const s of services) {
    if (s.cancelled || s.date !== event.event_date) continue;
    if (shiftOfTime(s.schedule.start_time) === event.shift) msgs.push(`${s.schedule.name} (culto fixo)`);
  }
  return msgs;
}
