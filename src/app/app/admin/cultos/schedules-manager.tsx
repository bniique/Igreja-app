"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImageUp, Pencil, Plus, Trash2, X } from "lucide-react";

import { discardUploadedPoster } from "@/app/app/mural/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DEPARTMENTS, getDepartment } from "@/lib/departments";
import { describeRecurrence, WEEKDAYS } from "@/lib/services";
import { uploadPoster } from "@/lib/upload-image";
import { cn } from "@/lib/utils";
import type { ServiceSchedule } from "@/types/database";

import { deleteSchedule, saveSchedule } from "./actions";

const WEEKS = [
  { value: 0, label: "Toda semana" },
  { value: 1, label: "1º do mês" },
  { value: 2, label: "2º do mês" },
  { value: 3, label: "3º do mês" },
  { value: 4, label: "4º do mês" },
  { value: 5, label: "5º do mês" },
];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border-2 px-3 py-1.5 text-xs font-semibold",
        active ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
      )}
    >
      {children}
    </button>
  );
}

function ScheduleForm({ schedule, onDone }: { schedule: ServiceSchedule | null; onDone: () => void }) {
  const router = useRouter();
  const [name, setName] = useState(schedule?.name ?? "");
  const [department, setDepartment] = useState(schedule?.department ?? "");
  const [weekday, setWeekday] = useState(schedule?.weekday ?? 0);
  const [week, setWeek] = useState(schedule?.week_of_month ?? 0);
  const [time, setTime] = useState(schedule?.start_time.slice(0, 5) ?? "19:00");
  const [description, setDescription] = useState(schedule?.description ?? "");
  const [active, setActive] = useState(schedule?.active ?? true);
  const [banner, setBanner] = useState<string | null>(schedule?.banner_url ?? null);
  const [uploaded, setUploaded] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setFormError(null);
    try {
      const url = await uploadPoster(file, "cultos");
      if (uploaded) void discardUploadedPoster(uploaded);
      setUploaded(url);
      setBanner(url);
    } catch (err) {
      console.error(err);
      setFormError("Não foi possível enviar a imagem. Tente de novo.");
    } finally {
      setUploading(false);
    }
  }

  function cancel() {
    if (uploaded) void discardUploadedPoster(uploaded);
    onDone();
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const r = await saveSchedule(schedule?.id ?? null, {
        name,
        department,
        weekday,
        weekOfMonth: week,
        startTime: time,
        description,
        bannerUrl: banner ?? "",
        active,
      });
      if (r.ok) {
        onDone();
        router.refresh();
      } else {
        setFormError(r.error);
        setErrors(r.fieldErrors ?? {});
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border-2 border-primary/30 bg-white p-4 shadow-sm">
      <div className="space-y-1.5">
        <Label htmlFor="sc-name">Nome do culto</Label>
        <Input id="sc-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Culto de Missões" maxLength={80} />
        {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
      </div>
      <div className="space-y-1.5">
        <Label>Dia da semana</Label>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((d, i) => (
            <Chip key={d} active={weekday === i} onClick={() => setWeekday(i)}><span className="capitalize">{d}</span></Chip>
          ))}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Repete</Label>
        <div className="flex flex-wrap gap-2">
          {WEEKS.map((w) => (
            <Chip key={w.value} active={week === w.value} onClick={() => setWeek(w.value)}>{w.label}</Chip>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{describeRecurrence({ weekday, week_of_month: week || null })}</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="sc-time">Horário</Label>
        <Input id="sc-time" type="time" className="w-32" value={time} onChange={(e) => setTime(e.target.value)} />
        {errors.startTime && <p className="text-sm text-destructive">{errors.startTime}</p>}
      </div>
      <div className="space-y-1.5">
        <Label>Departamento responsável (opcional)</Label>
        <div className="flex flex-wrap gap-2">
          <Chip active={department === ""} onClick={() => setDepartment("")}>Igreja toda</Chip>
          {DEPARTMENTS.map((d) => (
            <Chip key={d.slug} active={department === d.slug} onClick={() => setDepartment(d.slug)}>{d.name}</Chip>
          ))}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="sc-desc">Descrição (opcional)</Label>
        <Textarea id="sc-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
      </div>
      <div className="space-y-1.5">
        <Label>Banner padrão</Label>
        <div className="flex items-center gap-3">
          {banner ? (
            // eslint-disable-next-line @next/next/no-img-element -- banner do culto
            <img src={banner} alt="" className="h-24 w-[54px] rounded-md border object-cover" />
          ) : (
            <div className="flex h-24 w-[54px] items-center justify-center rounded-md border bg-muted text-[10px] text-muted-foreground">sem</div>
          )}
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold text-primary">
            <ImageUp className="size-4" /> {uploading ? "Enviando…" : banner ? "Trocar imagem" : "Enviar imagem"}
            <input type="file" accept="image/*" className="sr-only" onChange={onPick} disabled={uploading} />
          </label>
        </div>
        <p className="text-xs text-muted-foreground">Formato stories (9:16). A mídia continua podendo trocar o banner de um dia ou daqui pra frente.</p>
        {errors.bannerUrl && <p className="text-sm text-destructive">{errors.bannerUrl}</p>}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-primary" checked={active} onChange={(e) => setActive(e.target.checked)} />
        Culto ativo (aparece no calendário)
      </label>
      {formError && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" onClick={cancel} disabled={pending}>Cancelar</Button>
        <Button type="submit" disabled={pending || uploading}>{pending ? "Salvando…" : "Salvar"}</Button>
      </div>
    </form>
  );
}

export function SchedulesManager({ schedules }: { schedules: ServiceSchedule[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-3">
      {editing === "new" ? (
        <ScheduleForm schedule={null} onDone={() => setEditing(null)} />
      ) : (
        <Button size="lg" className="w-full" onClick={() => setEditing("new")} disabled={editing !== null}>
          <Plus /> Novo culto fixo
        </Button>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
      {schedules.map((s) =>
        editing === s.id ? (
          <ScheduleForm key={s.id} schedule={s} onDone={() => setEditing(null)} />
        ) : (
          <article key={s.id} className={cn("flex gap-3 rounded-2xl border bg-white p-3 shadow-sm", !s.active && "opacity-60")}>
            {s.banner_url ? (
              // eslint-disable-next-line @next/next/no-img-element -- banner do culto
              <img src={s.banner_url} alt="" className="h-24 w-[54px] shrink-0 rounded-md border object-cover" />
            ) : (
              <div className="h-24 w-[54px] shrink-0 rounded-md border bg-muted" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="font-semibold">{s.name}</p>
                {!s.active && <Badge variant="secondary">Pausado</Badge>}
              </div>
              <p className="text-sm text-muted-foreground">
                {describeRecurrence(s)} · {s.start_time.slice(0, 5)}
              </p>
              {s.department && <p className="text-xs text-muted-foreground">{getDepartment(s.department)?.name ?? s.department}</p>}
              <div className="mt-2 flex gap-1">
                <Button variant="outline" size="sm" onClick={() => setEditing(s.id)} disabled={editing !== null || pending}>
                  <Pencil /> Alterar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  disabled={editing !== null || pending}
                  onClick={() => {
                    if (!window.confirm(`Excluir "${s.name}" da programação? As trocas de banner dele também somem. Se for só uma pausa, use "Alterar" e desmarque "Culto ativo".`)) return;
                    setError(null);
                    startTransition(async () => {
                      const r = await deleteSchedule(s.id);
                      if (r.ok) router.refresh();
                      else setError(r.error);
                    });
                  }}
                >
                  <Trash2 /> Excluir
                </Button>
              </div>
            </div>
          </article>
        ),
      )}
      {editing !== null && editing !== "new" && (
        <Button variant="ghost" className="w-full" onClick={() => setEditing(null)}><X /> Fechar edição</Button>
      )}
    </div>
  );
}
