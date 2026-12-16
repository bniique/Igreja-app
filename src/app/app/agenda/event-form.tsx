"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Globe, Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SHIFT_LABELS } from "@/lib/agenda";
import { DEPARTMENTS } from "@/lib/departments";
import { cn } from "@/lib/utils";
import type { CalendarEvent, DayShift } from "@/types/database";

import { createEvent, updateEvent } from "./actions";

const OTHER = "__outro";

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function Pill({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 px-3 text-sm font-semibold transition-colors",
        selected ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white active:bg-secondary",
      )}
    >
      {children}
    </button>
  );
}

export function EventForm({
  initial,
  myDepartments,
  today,
  isAdmin,
}: {
  initial?: CalendarEvent;
  myDepartments: string[];
  today: string;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const known = DEPARTMENTS.some((d) => d.slug === initial?.department);
  // líder vê primeiro os próprios departamentos
  const deptOptions = [...DEPARTMENTS].sort(
    (a, b) => Number(myDepartments.includes(b.slug)) - Number(myDepartments.includes(a.slug)),
  );

  const [title, setTitle] = useState(initial?.title ?? "");
  const [deptChoice, setDeptChoice] = useState(
    initial ? (known ? initial.department : OTHER) : (myDepartments[0] ?? ""),
  );
  const [otherDept, setOtherDept] = useState(initial && !known ? initial.department : "");
  const [eventDate, setEventDate] = useState(initial?.event_date ?? "");
  const [shift, setShift] = useState<DayShift | "">(initial?.shift ?? "");
  const [startTime, setStartTime] = useState(initial?.start_time?.slice(0, 5) ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [visibility, setVisibility] = useState<"all" | "departments">(initial?.visibility ?? "all");
  const [visibleTo, setVisibleTo] = useState<string[]>(initial?.visible_to ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function chooseVisibility(v: "all" | "departments") {
    setVisibility(v);
    if (v === "departments" && visibleTo.length === 0 && deptChoice && deptChoice !== OTHER) setVisibleTo([deptChoice]);
  }

  function toggleVisible(slug: string) {
    setVisibleTo((list) => (list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug]));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const input = {
      title,
      department: deptChoice === OTHER ? otherDept : deptChoice,
      eventDate,
      shift: shift as DayShift,
      startTime,
      description,
      visibility,
      visibleTo: visibleTo as never[],
    };
    startTransition(async () => {
      const r = initial ? await updateEvent(initial.id, input) : await createEvent(input);
      if (r.ok) {
        router.push("/app/agenda");
        router.refresh();
      } else {
        setFormError(r.error);
        setErrors(r.fieldErrors ?? {});
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-4 shadow-sm">
      <Field label="Nome do evento" error={errors.title}>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Reunião de líderes, Ensaio, Congresso" />
      </Field>

      <Field label="Departamento" error={errors.department}>
        <div className="flex flex-wrap gap-2">
          {deptOptions.map((d) => (
            <button
              key={d.slug}
              type="button"
              aria-pressed={deptChoice === d.slug}
              onClick={() => setDeptChoice(d.slug)}
              className={cn(
                "flex items-center gap-2 rounded-full border-2 py-1 pr-3 pl-1 text-xs font-semibold",
                deptChoice === d.slug ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- logo local */}
              <img src={d.logo} alt="" className="size-7 rounded-full border bg-white object-cover" />
              {d.name}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={deptChoice === OTHER}
            onClick={() => setDeptChoice(OTHER)}
            className={cn(
              "rounded-full border-2 px-3 py-1 text-xs font-semibold",
              deptChoice === OTHER ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
            )}
          >
            Outro
          </button>
        </div>
        {deptChoice === OTHER && (
          <Input className="mt-2" value={otherDept} onChange={(e) => setOtherDept(e.target.value)} placeholder="Nome do departamento" maxLength={60} />
        )}
      </Field>

      <Field label="Data" error={errors.eventDate}>
        <Input type="date" min={initial ? undefined : today} value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
      </Field>

      <Field label="Turno" error={errors.shift}>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(SHIFT_LABELS) as DayShift[]).map((s) => (
            <Pill key={s} selected={shift === s} onClick={() => setShift(s)}>
              {SHIFT_LABELS[s]}
            </Pill>
          ))}
        </div>
      </Field>

      <Field label="Horário (opcional)" error={errors.startTime}>
        <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
      </Field>

      <Field label="Detalhes (opcional)" error={errors.description}>
        <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Local, o que vai acontecer…" />
      </Field>

      <Field label="Quem pode ver no calendário?" error={errors.visibleTo}>
        <div className="grid grid-cols-2 gap-2">
          <Pill selected={visibility === "all"} onClick={() => chooseVisibility("all")}>
            <Globe className="size-4" aria-hidden /> Toda a igreja
          </Pill>
          <Pill selected={visibility === "departments"} onClick={() => chooseVisibility("departments")}>
            <Lock className="size-4" aria-hidden /> Só departamentos
          </Pill>
        </div>
        {visibility === "departments" && (
          <div className="mt-2 space-y-2 rounded-xl bg-secondary/60 p-3">
            <p className="text-xs text-muted-foreground">Só as pessoas desses departamentos (e a administração/pastor) vão ver:</p>
            <div className="flex flex-wrap gap-2">
              {DEPARTMENTS.map((d) => (
                <button
                  key={d.slug}
                  type="button"
                  aria-pressed={visibleTo.includes(d.slug)}
                  onClick={() => toggleVisible(d.slug)}
                  className={cn(
                    "rounded-full border-2 px-3 py-1.5 text-xs font-semibold",
                    visibleTo.includes(d.slug) ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
                  )}
                >
                  {d.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </Field>

      {!initial && !isAdmin && (
        <p className="rounded-lg bg-secondary p-3 text-xs text-muted-foreground">
          O pedido vai para a administração aprovar. Depois de aprovado, aparece no calendário.
        </p>
      )}
      {formError && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}

      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1" onClick={() => router.back()} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" className="flex-1" disabled={pending}>
          {pending ? "Enviando…" : initial ? "Salvar" : isAdmin ? "Adicionar" : "Enviar pedido"}
        </Button>
      </div>
    </form>
  );
}
