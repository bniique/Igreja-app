"use client";

import { useState, useTransition } from "react";
import { AlertTriangle } from "lucide-react";

import { DepartmentPicker, departmentValue } from "@/components/app/department-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FORMAT_LABELS, FORMATS, LEAD_DAYS } from "@/lib/briefing";
import { cn } from "@/lib/utils";
import type { MediaFormat } from "@/types/database";

import { createBriefing } from "./actions";

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

export function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex items-center gap-2 rounded-xl border bg-white p-3 text-sm">
      <input type="checkbox" className="size-4 accent-primary" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {children}
    </label>
  );
}

export function BriefingForm({
  kind,
  minNormalDate,
  today,
  nowTime,
  myDepartments,
  onDone,
}: {
  kind: "festividade" | "evento";
  minNormalDate: string;
  today: string;
  nowTime: string;
  myDepartments: string[];
  onDone: () => void;
}) {
  const [department, setDepartment] = useState(myDepartments[0] ?? "");
  const [form, setForm] = useState({
    eventName: "",
    eventDate: today,
    eventTime: nowTime,
    location: "",
    theme: "",
    verse: "",
    confirmedNames: "",
    notes: "",
  });
  const [formats, setFormats] = useState<MediaFormat[]>([]);
  const [publishOnMural, setPublishOnMural] = useState(true);
  const [readOnPulpit, setReadOnPulpit] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const festa = kind === "festividade";

  // só avisa depois que a pessoa escolhe a data (a data já vem preenchida com hoje)
  const [dateTouched, setDateTouched] = useState(false);
  const tooSoon = festa && dateTouched && !!form.eventDate && form.eventDate < minNormalDate;

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function toggleFormat(f: MediaFormat) {
    setFormats((list) => (list.includes(f) ? list.filter((x) => x !== f) : [...list, f]));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const r = await createBriefing({
        ...form,
        kind,
        department: departmentValue(department),
        formats,
        publishOnMural,
        readOnPulpit,
      });
      if (r.ok) {
        setErrors({});
        onDone();
      } else {
        setFormError(r.error);
        setErrors(r.fieldErrors ?? {});
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-4 shadow-sm">
      {festa && (
        <p className="rounded-lg bg-secondary p-3 text-xs text-muted-foreground">
          Peça com pelo menos <b>1 mês ({LEAD_DAYS} dias)</b> de antecedência.
        </p>
      )}

      <Field label="Departamento" error={errors.department}>
        <DepartmentPicker value={department} onChange={setDepartment} preferred={myDepartments} />
      </Field>
      <Field label={festa ? "Nome da festividade" : "Nome do evento"} error={errors.eventName}>
        <Input
          value={form.eventName}
          onChange={(e) => set("eventName", e.target.value)}
          placeholder={festa ? "Ex.: Festividade de Jovens" : "Ex.: Passeio das Crianças"}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Data" error={errors.eventDate}>
          <Input type="date" min={today} value={form.eventDate} onChange={(e) => {
              set("eventDate", e.target.value);
              setDateTouched(true);
            }}
          />
        </Field>
        <Field label="Horário" error={errors.eventTime}>
          <Input type="time" value={form.eventTime} onChange={(e) => set("eventTime", e.target.value)} />
        </Field>
      </div>

      {tooSoon && (
        <p className="flex items-start gap-2 rounded-xl border-2 border-warning bg-warning/10 p-3 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            Faltam menos de {LEAD_DAYS} dias: o pedido vai entrar como <b>urgência</b> e o prazo de entrega final pode
            sofrer alteração.
          </span>
        </p>
      )}

      <Field label="Local (opcional)" error={errors.location} hint="Só se não for no templo sede.">
        <Input value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="Ex.: Chácara Recanto" />
      </Field>

      {festa ? (
        <>
          <Field label="Tema oficial" error={errors.theme}>
            <Input value={form.theme} onChange={(e) => set("theme", e.target.value)} />
          </Field>
          <Field label="Versículo base" error={errors.verse}>
            <Input value={form.verse} onChange={(e) => set("verse", e.target.value)} placeholder="Ex.: Josué 1:9" />
          </Field>
          <Field label="Nomes confirmados" error={errors.confirmedNames} hint="Preletor, cantores, dirigentes — do jeito que deve sair na arte.">
            <Textarea rows={3} value={form.confirmedNames} onChange={(e) => set("confirmedNames", e.target.value)} />
          </Field>
        </>
      ) : (
        <Field label="Como vai ser?" error={errors.notes} hint="Programação, público, o que vai acontecer.">
          <Textarea rows={4} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
        </Field>
      )}

      <Field label="O que você precisa da mídia?" error={errors.formats}>
        <div className="flex flex-wrap gap-2">
          {FORMATS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={formats.includes(f)}
              onClick={() => toggleFormat(f)}
              className={cn(
                "rounded-full border-2 px-3 py-2 text-xs font-semibold",
                formats.includes(f) ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
              )}
            >
              {FORMAT_LABELS[f]}
            </button>
          ))}
        </div>
      </Field>

      <div className="space-y-2">
        <Label>Divulgação</Label>
        <Check checked={publishOnMural} onChange={setPublishOnMural}>Divulgar no mural do app</Check>
        <Check checked={readOnPulpit} onChange={setReadOnPulpit}>Ler o aviso no púlpito</Check>
      </div>

      {festa && (
        <Field label="Observações (opcional)" error={errors.notes}>
          <Textarea rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Cores, referências, links de fotos dos convidados…" />
        </Field>
      )}

      {formError && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Enviando…" : "Enviar para a mídia"}
      </Button>
    </form>
  );
}
