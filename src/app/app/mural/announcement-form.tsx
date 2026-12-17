"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Megaphone, PartyPopper, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DEPARTMENTS } from "@/lib/departments";
import { uploadPoster } from "@/lib/upload-image";
import { cn } from "@/lib/utils";
import type { Announcement } from "@/types/database";

import { discardUploadedPoster, saveAnnouncement } from "./actions";

function withoutKey(obj: Record<string, string>, key: string) {
  const next = { ...obj };
  delete next[key];
  return next;
}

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

export type AnnouncementDraft = {
  title: string;
  description: string;
  eventDate: string;
  eventTime: string;
  posterUrl: string | null;
  kind?: "aviso" | "festividade";
  theme?: string;
  singers?: string;
  department?: string;
  showOnMural?: boolean;
  showOnPulpit?: boolean;
};

/** `draft` + `requestId`: publicar a partir de um pedido de aviso do administrativo. */
export function AnnouncementForm({
  initial,
  draft,
  requestId,
}: {
  initial?: Announcement;
  draft?: AnnouncementDraft;
  requestId?: string;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<"aviso" | "festividade">(
    initial ? (initial.is_festivity ? "festividade" : "aviso") : (draft?.kind ?? "aviso"),
  );
  const [showOnMural, setShowOnMural] = useState(initial?.show_on_mural ?? draft?.showOnMural ?? true);
  const [showOnPulpit, setShowOnPulpit] = useState(initial?.show_on_pulpit ?? draft?.showOnPulpit ?? false);
  const [form, setForm] = useState({
    title: initial?.title ?? draft?.title ?? "",
    description: initial?.description ?? draft?.description ?? "",
    eventDate: initial?.event_date ?? draft?.eventDate ?? "",
    eventTime: initial?.event_time?.slice(0, 5) ?? draft?.eventTime ?? "",
    theme: initial?.theme ?? draft?.theme ?? "",
    preacher: initial?.preacher ?? "",
    singers: initial?.singers ?? draft?.singers ?? "",
    galleryUrl: initial?.gallery_url ?? "",
    reelsUrl: initial?.reels_url ?? "",
    department: initial?.department ?? draft?.department ?? "",
  });
  const [posterUrl, setPosterUrl] = useState<string | null>(initial?.poster_url ?? draft?.posterUrl ?? null);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((x) => withoutKey(x, key));
  }

  /** Apaga do Storage imagens enviadas nesta tela que não serão usadas. */
  function discardIfNew(url: string | null) {
    if (url && url !== initial?.poster_url && url !== draft?.posterUrl) void discardUploadedPoster(url);
  }

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrors((x) => ({ ...x, posterUrl: "Escolha uma imagem (foto ou arte do cartaz)." }));
      return;
    }
    setUploading(true);
    setErrors((x) => withoutKey(x, "posterUrl"));
    try {
      const url = await uploadPoster(file);
      discardIfNew(posterUrl);
      setPosterUrl(url);
    } catch (err) {
      console.error("Falha ao enviar cartaz", err);
      setErrors((x) => ({ ...x, posterUrl: "Não foi possível enviar a imagem. Tente de novo." }));
    } finally {
      setUploading(false);
    }
  }

  function removePoster() {
    discardIfNew(posterUrl);
    setPosterUrl(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const result = await saveAnnouncement(initial?.id ?? null, { ...form, kind, posterUrl: posterUrl ?? "", showOnMural, showOnPulpit }, requestId);
      if (result.ok) {
        router.push("/app/mural");
        router.refresh();
      } else {
        setFormError(result.error);
        setErrors(result.fieldErrors ?? {});
      }
    });
  }

  const busy = pending || uploading;

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-4 shadow-sm">
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            { id: "aviso", label: "Aviso", icon: Megaphone },
            { id: "festividade", label: "Festividade", icon: PartyPopper },
          ] as const
        ).map((k) => (
          <button
            key={k.id}
            type="button"
            aria-pressed={kind === k.id}
            onClick={() => setKind(k.id)}
            className={cn(
              "flex h-14 items-center justify-center gap-2 rounded-xl border-2 text-sm font-semibold transition-colors",
              kind === k.id ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white active:bg-secondary",
            )}
          >
            <k.icon className="size-4" aria-hidden /> {k.label}
          </button>
        ))}
      </div>

      <Field label="Cartaz (opcional)" error={errors.posterUrl}>
        {posterUrl ? (
          <div className="relative overflow-hidden rounded-xl border bg-secondary">
            {/* eslint-disable-next-line @next/next/no-img-element -- prévia do cartaz enviado */}
            <img src={posterUrl} alt="Prévia do cartaz" className="mx-auto max-h-80 object-contain" />
            <div className="absolute top-2 right-2 flex gap-2">
              <Button type="button" size="sm" variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy}>
                Trocar
              </Button>
              <Button type="button" size="icon" variant="secondary" aria-label="Remover cartaz" onClick={removePoster} disabled={busy}>
                <X />
              </Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="flex h-32 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input text-sm text-muted-foreground active:bg-secondary"
          >
            <ImagePlus className="size-6" aria-hidden />
            {uploading ? "Enviando imagem…" : "Escolher imagem do cartaz"}
          </button>
        )}
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickFile} />
      </Field>

      <Field label="Departamento (opcional)" error={errors.department} hint="A logo aparece no aviso.">
        <div className="flex flex-wrap gap-2">
          {DEPARTMENTS.map((d) => {
            const selected = form.department === d.slug;
            return (
              <button
                key={d.slug}
                type="button"
                aria-pressed={selected}
                onClick={() => set("department", selected ? "" : d.slug)}
                className={cn(
                  "flex items-center gap-2 rounded-full border-2 py-1 pr-3 pl-1 text-xs font-semibold transition-colors",
                  selected ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- logo local */}
                <img src={d.logo} alt="" className="size-7 rounded-full border bg-white object-cover" />
                {d.name}
              </button>
            );
          })}
        </div>
      </Field>

      <Field label="Título" error={errors.title}>
        <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder={kind === "festividade" ? "Ex.: Festividade de Jovens" : "Ex.: Santa Ceia"} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label={kind === "festividade" ? "Data" : "Data (opcional)"} error={errors.eventDate}>
          <Input type="date" value={form.eventDate} onChange={(e) => set("eventDate", e.target.value)} />
        </Field>
        <Field label="Horário (opcional)" error={errors.eventTime}>
          <Input type="time" value={form.eventTime} onChange={(e) => set("eventTime", e.target.value)} />
        </Field>
      </div>

      <Field label="Tema (opcional)" error={errors.theme}>
        <Input value={form.theme} onChange={(e) => set("theme", e.target.value)} />
      </Field>
      <Field label="Preletor (opcional)" error={errors.preacher}>
        <Input value={form.preacher} onChange={(e) => set("preacher", e.target.value)} placeholder="Ex.: Pr. João Silva" />
      </Field>
      <Field label="Cantores (opcional)" error={errors.singers}>
        <Input value={form.singers} onChange={(e) => set("singers", e.target.value)} placeholder="Ex.: Cantora Maria, Grupo Shalom" />
      </Field>
      <Field label="Descrição (opcional)" error={errors.description}>
        <Textarea rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Detalhes, endereço, o que levar…" />
      </Field>

      <div className="space-y-2">
        <Label>Onde aparece?</Label>
        <label className="flex items-center gap-2 rounded-xl border bg-white p-3 text-sm">
          <input type="checkbox" className="size-4 accent-primary" checked={showOnMural} onChange={(e) => setShowOnMural(e.target.checked)} />
          No mural do app
        </label>
        <label className="flex items-center gap-2 rounded-xl border bg-white p-3 text-sm">
          <input type="checkbox" className="size-4 accent-primary" checked={showOnPulpit} onChange={(e) => setShowOnPulpit(e.target.checked)} />
          Enviar pro púlpito (lido no culto)
        </label>
        {errors.showOnMural && <p className="text-sm text-destructive">{errors.showOnMural}</p>}
      </div>

      <div className="space-y-4 rounded-xl bg-secondary/60 p-3">
        <p className="text-sm font-semibold">Depois do culto (Galeria)</p>
        <Field label="Link das fotos (opcional)" error={errors.galleryUrl} hint="Álbum do Google Drive, Google Fotos etc.">
          <Input type="url" inputMode="url" value={form.galleryUrl} onChange={(e) => set("galleryUrl", e.target.value)} placeholder="https://" />
        </Field>
        <Field label="Link do vídeo / reels (opcional)" error={errors.reelsUrl} hint="Instagram, YouTube etc.">
          <Input type="url" inputMode="url" value={form.reelsUrl} onChange={(e) => set("reelsUrl", e.target.value)} placeholder="https://" />
        </Field>
      </div>

      {formError && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}

      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1" onClick={() => router.back()} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" className="flex-1" disabled={busy}>
          {pending ? "Salvando…" : initial ? "Salvar" : "Publicar"}
        </Button>
      </div>
    </form>
  );
}
