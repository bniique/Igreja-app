export const CHURCH_TZ = "America/Sao_Paulo";

/** Data de hoje no fuso da igreja, no formato YYYY-MM-DD (igual a public.church_today()). */
export function churchToday(now: Date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: CHURCH_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

const timeFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: CHURCH_TZ, hour: "2-digit", minute: "2-digit" });
const longDateFmt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
});

export function formatTime(iso: string) {
  return timeFmt.format(new Date(iso));
}

/** "domingo, 20 de dezembro" a partir de YYYY-MM-DD. */
export function formatLongDate(isoDate: string) {
  return longDateFmt.format(new Date(`${isoDate}T12:00:00Z`));
}

/** Instante de N dias atrás, em ISO (para filtros de "publicado recentemente"). */
export function daysAgoIso(days: number, now: Date = new Date()) {
  return new Date(now.getTime() - days * 86_400_000).toISOString();
}

/** Hora atual no fuso da igreja, "HH:MM". */
export function churchNowTime(now: Date = new Date()) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: CHURCH_TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(now);
}
