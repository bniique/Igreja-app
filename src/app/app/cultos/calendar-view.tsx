"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { EventCard } from "@/components/agenda/event-card";
import { ServiceCard } from "@/components/cultos/service-card";
import { AnnouncementCard } from "@/components/mural/announcement-card";
import { Button } from "@/components/ui/button";
import { formatLongDate } from "@/lib/dates";
import type { ServiceOccurrence } from "@/lib/services";
import { cn } from "@/lib/utils";
import type { Announcement, CalendarEvent } from "@/types/database";

const WEEK_HEADER = ["D", "S", "T", "Q", "Q", "S", "S"];

type Dot = "culto" | "evento" | "festividade" | "aviso" | "cancelado";

const DOT_CLASS: Record<Dot, string> = {
  culto: "bg-primary",
  evento: "bg-emerald-600",
  festividade: "bg-brand-gold",
  aviso: "bg-muted-foreground/60",
  cancelado: "bg-destructive",
};

export function CalendarView({
  month,
  label,
  today,
  prevHref,
  nextHref,
  occurrences,
  announcements,
  events,
  canEdit,
  isAdmin,
  meId,
}: {
  month: string; // YYYY-MM
  label: string;
  today: string;
  prevHref: string | null;
  nextHref: string | null;
  occurrences: ServiceOccurrence[];
  announcements: Announcement[];
  events: CalendarEvent[];
  canEdit: boolean;
  isAdmin: boolean;
  meId: string;
}) {
  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const dateOf = (day: number) => `${month}-${String(day).padStart(2, "0")}`;

  const servicesByDate = new Map<string, ServiceOccurrence[]>();
  for (const o of occurrences) servicesByDate.set(o.date, [...(servicesByDate.get(o.date) ?? []), o]);
  const eventsByDate = new Map<string, Announcement[]>();
  for (const a of announcements) {
    if (a.event_date) eventsByDate.set(a.event_date, [...(eventsByDate.get(a.event_date) ?? []), a]);
  }

  const agendaByDate = new Map<string, CalendarEvent[]>();
  for (const e of events) agendaByDate.set(e.event_date, [...(agendaByDate.get(e.event_date) ?? []), e]);

  const initial = today.startsWith(month)
    ? today
    : [...servicesByDate.keys(), ...eventsByDate.keys(), ...agendaByDate.keys()].sort()[0] ?? dateOf(1);
  const [selected, setSelected] = useState(initial);

  function dotsFor(date: string): Dot[] {
    const dots: Dot[] = [];
    for (const o of servicesByDate.get(date) ?? []) dots.push(o.cancelled ? "cancelado" : "culto");
    for (const a of eventsByDate.get(date) ?? []) dots.push(a.is_festivity ? "festividade" : "aviso");
    for (let i = 0; i < (agendaByDate.get(date) ?? []).length; i++) dots.push("evento");
    return dots;
  }

  const selServices = servicesByDate.get(selected) ?? [];
  const selEvents = eventsByDate.get(selected) ?? [];
  const selAgenda = agendaByDate.get(selected) ?? [];

  return (
    <div>
      <div className="rounded-2xl bg-white p-3 shadow-sm">
        <nav className="mb-2 flex items-center justify-between">
          {prevHref ? (
            <Button asChild variant="ghost" size="icon" aria-label="Mês anterior">
              <Link href={prevHref} scroll={false}>
                <ChevronLeft />
              </Link>
            </Button>
          ) : (
            <span className="size-9" />
          )}
          <p className="font-display font-extrabold text-primary uppercase">{label}</p>
          {nextHref ? (
            <Button asChild variant="ghost" size="icon" aria-label="Próximo mês">
              <Link href={nextHref} scroll={false}>
                <ChevronRight />
              </Link>
            </Button>
          ) : (
            <span className="size-9" />
          )}
        </nav>

        <div className="grid grid-cols-7 text-center text-xs font-semibold text-muted-foreground">
          {WEEK_HEADER.map((d, i) => (
            <span key={i} className="py-1">
              {d}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstWeekday }, (_, i) => (
            <span key={`b${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const date = dateOf(i + 1);
            const dots = dotsFor(date);
            const isSel = date === selected;
            const isPast = date < today;
            return (
              <button
                key={date}
                type="button"
                onClick={() => setSelected(date)}
                aria-pressed={isSel}
                aria-label={`${formatLongDate(date)}${dots.length ? `, ${dots.length} evento(s)` : ""}`}
                className={cn(
                  "flex aspect-square flex-col items-center justify-center gap-1 rounded-xl text-sm font-semibold transition-colors",
                  isSel ? "bg-primary text-primary-foreground" : "active:bg-secondary",
                  !isSel && date === today && "ring-2 ring-primary ring-inset",
                  !isSel && isPast && "text-muted-foreground/50",
                )}
              >
                {i + 1}
                <span className="flex h-1.5 gap-0.5">
                  {dots.slice(0, 4).map((d, k) => (
                    <span key={k} className={cn("size-1.5 rounded-full", isSel ? "bg-white" : DOT_CLASS[d])} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 border-t pt-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", DOT_CLASS.culto)} /> Culto</span>
          <span className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", DOT_CLASS.evento)} /> Evento</span>
          <span className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", DOT_CLASS.festividade)} /> Festividade</span>
          <span className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", DOT_CLASS.aviso)} /> Aviso</span>
          <span className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", DOT_CLASS.cancelado)} /> Sem culto</span>
        </div>
      </div>

      <section className="mt-4" aria-live="polite">
        <h2 className="mb-2 text-sm font-bold text-primary first-letter:uppercase">
          {selected === today ? "Hoje · " : ""}
          {formatLongDate(selected)}
        </h2>
        {selServices.length === 0 && selEvents.length === 0 && selAgenda.length === 0 ? (
          <p className="rounded-2xl bg-white/80 p-6 text-center text-sm text-muted-foreground">Nada programado neste dia.</p>
        ) : (
          <div className="space-y-3">
            {selEvents.map((a) => (
              <AnnouncementCard key={a.id} announcement={a} canEdit={canEdit} />
            ))}
            {selAgenda.map((e) => (
              <EventCard key={e.id} event={e} canManage={isAdmin || e.requester_id === meId} />
            ))}
            {selServices.map((o) => (
              <ServiceCard key={o.key} occurrence={o} canEdit={canEdit && selected >= today} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
