"use client";

import { useEffect, useState } from "react";
import { Check, Megaphone } from "lucide-react";

import { formatLongDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

export type PulpitAnnouncement = {
  id: string;
  title: string;
  description: string | null;
  event_date: string | null;
  event_time: string | null;
  is_festivity: boolean;
};

/** Avisos que a mídia mandou para o púlpito. "Lido" fica só neste aparelho, no dia. */
export function PulpitAnnouncements({ items, serviceDate }: { items: PulpitAnnouncement[]; serviceDate: string }) {
  const key = `pulpito-lidos-${serviceDate}`;
  const [read, setRead] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lê o que foi marcado neste aparelho
      if (Array.isArray(saved)) setRead(saved);
    } catch {
      /* ignora */
    }
  }, [key]);

  function toggle(id: string) {
    setRead((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* ignora */
      }
      return next;
    });
  }

  if (items.length === 0) return null;

  return (
    <section className="mb-5 space-y-2">
      <h2 className="flex items-center gap-2 text-sm font-bold text-primary">
        <Megaphone className="size-4" /> Avisos para ler ({items.length - read.filter((id) => items.some((i) => i.id === id)).length})
      </h2>
      <ul className="space-y-2">
        {items.map((a) => {
          const done = read.includes(a.id);
          return (
            <li key={a.id} className={cn("rounded-xl border bg-white p-3 shadow-sm", done && "opacity-50")}>
              <p className="font-semibold">{a.title}</p>
              {a.event_date && (
                <p className="text-xs font-semibold text-primary first-letter:uppercase">
                  {formatLongDate(a.event_date)}
                  {a.event_time ? ` às ${a.event_time.slice(0, 5)}` : ""}
                </p>
              )}
              {a.description && <p className="mt-1 text-sm whitespace-pre-line">{a.description}</p>}
              <button
                type="button"
                onClick={() => toggle(a.id)}
                aria-pressed={done}
                className={cn(
                  "mt-2 inline-flex items-center gap-1 rounded-full border-2 px-3 py-1 text-xs font-semibold",
                  done ? "border-primary bg-primary text-primary-foreground" : "border-input",
                )}
              >
                <Check className="size-3.5" /> {done ? "Lido" : "Marcar como lido"}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
