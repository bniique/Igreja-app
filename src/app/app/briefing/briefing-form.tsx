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

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

const EMPTY = {
  eventName: "",
  eventDate: "",
  eventTime: "",
  theme: "",
  verse: "",
  confirmedNames: "",
  notes: "",
  urgencyReason: "",
};

export function BriefingForm({ minNormalDate, today, myDepartments, onDone }: { minNormalDate: string; today: string; myDepartments: string[]; onDone: () => void }) {
  const [department, setDepartment] = useState(myDepartments[0] ?? "");
  const [form, setForm] = useState(EMPTY);
  const [formats, setFormats] = useState<MediaFormat[]>([]);
  const [isUrgent, setIsUrgent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const tooSoon = !!form.eventDate && form.eventDate < minNormalDate;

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
      const r = await createBriefing({ ...form, department: departmentValue(department), formats, isUrgent: tooSoon && isUrgent });
      if (r.ok) {
        setForm(EMPTY);
        setFormats([]);
        setIsUrgent(false);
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
      <p className="rounded-lg bg-secondary p-3 text-xs text-muted-foreground">
        Todos os campos com informações do evento são obrigatórios. Peça com pelo menos <b>{LEAD_DAYS} dias</b> de antecedência.
      </p>

      <Field label="Departamento" error={errors.department}>
        <DepartmentPicker value={department} onChange={setDepartment} preferred={myDepartments} />
      </Field>
      <Field label="Nome do evento" error={errors.eventName}>
        <Input value={form.eventName} onChange={(e) => set("eventName", e.target.value)} placeholder="Ex.: Congresso de Jovens" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Data" error={errors.eventDate}>
          <Input type="date" min={today} value={form.eventDate} onChange={(e) => set("eventDate", e.target.value)} />
        </Field>
        <Field label="Horário" error={errors.eventTime}>
          <Input type="time" value={form.eventTime} onChange={(e) => set("eventTime", e.target.value)} />
        </Field>
      </div>

      {tooSoon && (
        <div className="space-y-3 rounded-xl border-2 border-warning bg-warning/10 p-3">
          <p className="flex items-start gap-2 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              Faltam menos de {LEAD_DAYS} dias para o evento. Só dá para enviar como <b>Pedido de Urgência</b>, que a
              mídia precisa aceitar.
            </span>
          </p>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={isUrgent} onChange={(e) => setIsUrgent(e.target.checked)} className="size-5 accent-primary" />
            Pedido de Urgência
          </label>
          {errors.isUrgent && <p className="text-sm text-destructive">{errors.isUrgent}</p>}
          {isUrgent && (
            <Field label="Por que é urgente?" error={errors.urgencyReason}>
              <Textarea rows={2} value={form.urgencyReason} onChange={(e) => set("urgencyReason", e.target.value)} />
            </Field>
          )}
        </div>
      )}

      <Field label="Tema oficial" error={errors.theme}>
        <Input value={form.theme} onChange={(e) => set("theme", e.target.value)} />
      </Field>
      <Field label="Versículo base" error={errors.verse}>
        <Input value={form.verse} onChange={(e) => set("verse", e.target.value)} placeholder="Ex.: Josué 1:9" />
      </Field>
      <Field label="Nomes confirmados" error={errors.confirmedNames} hint="Preletor, cantores, dirigentes — do jeito que deve sair na arte.">
        <Textarea rows={3} value={form.confirmedNames} onChange={(e) => set("confirmedNames", e.target.value)} />
      </Field>
      <Field label="O que você precisa?" error={errors.formats}>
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
      <Field label="Observações (opcional)" error={errors.notes}>
        <Textarea rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Cores, referências, links de fotos dos convidados…" />
      </Field>

      {formError && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending || (tooSoon && !isUrgent)}>
        {pending ? "Enviando…" : "Enviar para a mídia"}
      </Button>
    </form>
  );
}
