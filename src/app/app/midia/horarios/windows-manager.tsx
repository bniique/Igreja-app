"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BOOKING_LABELS, BOOKING_TYPES } from "@/lib/media-booking";
import { WEEKDAYS } from "@/lib/services";
import { cn } from "@/lib/utils";
import type { BookingType, MediaAvailability } from "@/types/database";

import { addWindow, deleteWindow, setWindowActive } from "./actions";

const SLOT_OPTIONS = [30, 60, 90, 120];

export function WindowsManager({ windows }: { windows: MediaAvailability[] }) {
  const [weekday, setWeekday] = useState(6);
  const [startTime, setStartTime] = useState("14:00");
  const [endTime, setEndTime] = useState("18:00");
  const [slotMinutes, setSlotMinutes] = useState(60);
  const [types, setTypes] = useState<BookingType[]>([...BOOKING_TYPES]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const r = await action();
      if (!r.ok) setError(r.error ?? "Erro.");
    });
  }

  const sorted = [...windows].sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time));

  return (
    <div className="space-y-5">
      <section className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
        <p className="text-sm font-semibold">Adicionar horário livre</p>
        <div className="space-y-1.5">
          <Label>Dia da semana</Label>
          <div className="grid grid-cols-4 gap-1.5">
            {WEEKDAYS.map((d, i) => (
              <button
                key={d}
                type="button"
                aria-pressed={weekday === i}
                onClick={() => setWeekday(i)}
                className={cn(
                  "h-10 rounded-lg border-2 text-xs font-semibold capitalize",
                  weekday === i ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
                )}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Das</Label>
            <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Até</Label>
            <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Duração de cada horário</Label>
          <div className="grid grid-cols-4 gap-1.5">
            {SLOT_OPTIONS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={slotMinutes === m}
                onClick={() => setSlotMinutes(m)}
                className={cn(
                  "h-10 rounded-lg border-2 text-xs font-semibold",
                  slotMinutes === m ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
                )}
              >
                {m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? "30" : ""}`}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Serve para</Label>
          <div className="flex flex-wrap gap-2">
            {BOOKING_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={types.includes(t)}
                onClick={() => setTypes((l) => (l.includes(t) ? l.filter((x) => x !== t) : [...l, t]))}
                className={cn(
                  "rounded-full border-2 px-3 py-1.5 text-xs font-semibold",
                  types.includes(t) ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
                )}
              >
                {BOOKING_LABELS[t]}
              </button>
            ))}
          </div>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button className="w-full" disabled={pending} onClick={() => run(() => addWindow({ weekday, startTime, endTime, slotMinutes, types }))}>
          <Plus /> Adicionar
        </Button>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-bold text-primary">Horários cadastrados</h2>
        {sorted.length === 0 ? (
          <p className="rounded-2xl bg-white/80 p-5 text-center text-sm text-muted-foreground">Nenhum horário ainda.</p>
        ) : (
          sorted.map((w) => (
            <div key={w.id} className={cn("flex items-center gap-3 rounded-xl border bg-white p-3 shadow-sm", !w.is_active && "opacity-60")}>
              <div className="min-w-0 flex-1">
                <p className="font-semibold capitalize">
                  {WEEKDAYS[w.weekday]} · {w.start_time.slice(0, 5)} – {w.end_time.slice(0, 5)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {w.slot_minutes} min cada · {w.booking_types.map((t) => BOOKING_LABELS[t]).join(", ")}
                </p>
              </div>
              <label className="flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={w.is_active}
                  onChange={(e) => run(() => setWindowActive(w.id, e.target.checked))}
                  className="size-5 accent-primary"
                />
                Ativo
              </label>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Excluir horário"
                className="text-destructive"
                disabled={pending}
                onClick={() => window.confirm("Excluir este horário livre?") && run(() => deleteWindow(w.id))}
              >
                <Trash2 />
              </Button>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
