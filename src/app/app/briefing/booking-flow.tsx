"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check, Users, Video } from "lucide-react";

import { DepartmentPicker, departmentValue } from "@/components/app/department-picker";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatLongDate } from "@/lib/dates";
import { availableSlots, BOOKING_LABELS, type Slot } from "@/lib/media-booking";
import { cn } from "@/lib/utils";
import type { BookingType, MediaAvailability } from "@/types/database";

import { createBooking } from "./booking-actions";

const ICONS: Record<BookingType, typeof Video> = { video: Video, photo: Camera, meeting: Users };

export function BookingFlow({
  windows,
  busy,
  today,
  nowIso,
  myDepartments,
  onDone,
}: {
  windows: MediaAvailability[];
  busy: { starts_at: string; ends_at: string }[];
  today: string;
  nowIso: string;
  myDepartments: string[];
  /** Chamado depois de agendar (a tela de pedidos fecha o formulário e mostra o aviso). */
  onDone?: () => void;
}) {
  const router = useRouter();
  const [type, setType] = useState<BookingType | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [department, setDepartment] = useState(myDepartments[0] ?? "");
  const [purpose, setPurpose] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  const offered = (["video", "photo", "meeting"] as BookingType[]).filter((t) =>
    windows.some((w) => w.is_active && w.booking_types.includes(t)),
  );
  const days = useMemo(
    () => (type ? availableSlots(windows, busy, type, today, 28, new Date(nowIso)) : []),
    [type, windows, busy, today, nowIso],
  );

  function submit() {
    if (!type || !slot) return;
    setFormError(null);
    startTransition(async () => {
      const r = await createBooking({ type, startsAt: slot.start, endsAt: slot.end, department: departmentValue(department), purpose });
      if (r.ok) {
        if (onDone) return onDone();
        setDone(true);
        setSlot(null);
        setPurpose("");
        setType(null);
        router.refresh();
      } else {
        setFormError(r.error);
        setErrors(r.fieldErrors ?? {});
      }
    });
  }

  if (offered.length === 0) {
    return (
      <p className="rounded-2xl bg-white/80 p-6 text-center text-sm text-muted-foreground">
        A mídia ainda não cadastrou horários disponíveis. Tente mais tarde.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {done && (
        <p className="flex items-center gap-2 rounded-xl bg-primary/10 p-3 text-sm text-primary">
          <Check className="size-4" /> Agendado! Ele aparece em “Meus agendamentos”.
        </p>
      )}
      <section className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
        <p className="text-sm font-semibold">1. O que você precisa?</p>
        <div className="grid gap-2">
          {offered.map((t) => {
            const Icon = ICONS[t];
            return (
              <button
                key={t}
                type="button"
                aria-pressed={type === t}
                onClick={() => {
                  setType(t);
                  setSlot(null);
                  setDone(false);
                }}
                className={cn(
                  "flex h-12 items-center gap-3 rounded-xl border-2 px-4 text-sm font-semibold",
                  type === t ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
                )}
              >
                <Icon className="size-4" aria-hidden /> {BOOKING_LABELS[t]}
              </button>
            );
          })}
        </div>
      </section>

      {type && (
        <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-sm font-semibold">2. Escolha um horário livre</p>
          {days.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum horário livre nas próximas 4 semanas.</p>
          ) : (
            <div className="max-h-[28rem] space-y-3 overflow-y-auto pr-1">
              {days.map((d) => (
                <div key={d.date}>
                  <p className="mb-1.5 text-xs font-bold text-primary first-letter:uppercase">{formatLongDate(d.date)}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {d.slots.map((s) => (
                      <button
                        key={s.start}
                        type="button"
                        aria-pressed={slot?.start === s.start}
                        onClick={() => setSlot(s)}
                        className={cn(
                          "h-10 rounded-lg border-2 text-sm font-semibold",
                          slot?.start === s.start ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
                        )}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {type && slot && (
        <section className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-sm font-semibold">3. Detalhes</p>
          <div className="space-y-1.5">
            <Label>Departamento</Label>
            <DepartmentPicker value={department} onChange={setDepartment} preferred={myDepartments} />
            {errors.department && <p className="text-sm text-destructive">{errors.department}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Objetivo</Label>
            <Textarea rows={3} value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="Ex.: gravar o convite do congresso com o pastor" />
            {errors.purpose && <p className="text-sm text-destructive">{errors.purpose}</p>}
          </div>
          {formError && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
          <Button size="lg" className="w-full" disabled={pending} onClick={submit}>
            {pending ? "Agendando…" : "Confirmar agendamento"}
          </Button>
        </section>
      )}
    </div>
  );
}
