"use client";

import { useRef, useState, useTransition } from "react";
import { Ban, Clock, ImagePlus, RotateCcw, Share2, X } from "lucide-react";

import { WhatsAppIcon } from "@/components/app/whatsapp-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cancelService, changeBanner, undoChange } from "@/app/app/cultos/actions";
import { discardUploadedPoster } from "@/app/app/mural/actions";
import { formatLongDate } from "@/lib/dates";
import { getDepartment } from "@/lib/departments";
import { describeRecurrence, type ServiceOccurrence } from "@/lib/services";
import { buildAnnouncementText, formatEventTime, whatsappUrl } from "@/lib/share";
import { shareImageWithText } from "@/lib/share-file";
import { uploadPoster } from "@/lib/upload-image";
import { cn } from "@/lib/utils";

function shortDate(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

export function ServiceCard({ occurrence: o, canEdit }: { occurrence: ServiceOccurrence; canEdit: boolean }) {
  const s = o.schedule;
  const time = formatEventTime(s.start_time);
  const date = formatLongDate(o.date);
  const dept = getDepartment(s.department);
  const text = buildAnnouncementText({ title: s.name, event_date: o.date, event_time: s.start_time, description: s.description });

  const fileRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [newBanner, setNewBanner] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function share() {
    setSharing(true);
    const shared = o.bannerUrl ? await shareImageWithText(o.bannerUrl, text, "banner") : false;
    setSharing(false);
    if (!shared) window.open(whatsappUrl(text), "_blank", "noopener");
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const url = await uploadPoster(file, "cultos");
      if (newBanner) void discardUploadedPoster(newBanner);
      setNewBanner(url);
    } catch (err) {
      console.error(err);
      setError("Não foi possível enviar a imagem. Tente de novo.");
    } finally {
      setUploading(false);
    }
  }

  function closeEditor() {
    if (newBanner) void discardUploadedPoster(newBanner);
    setNewBanner(null);
    setEditing(false);
    setError(null);
  }

  function run(action: () => Promise<{ ok: true } | { ok: false; error: string }>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setError(null);
    startTransition(async () => {
      const r = await action();
      if (r.ok) {
        setNewBanner(null);
        setEditing(false);
      } else setError(r.error);
    });
  }

  const busy = pending || uploading;

  return (
    <article className={cn("overflow-hidden rounded-2xl border bg-white shadow-sm", o.cancelled && "opacity-80")}>
      <div className="flex gap-3 p-3">
        <div className="relative w-24 shrink-0 overflow-hidden rounded-lg bg-secondary" style={{ aspectRatio: "9 / 16" }}>
          {o.bannerUrl && (
            <a href={o.bannerUrl} target="_blank" rel="noopener">
              {/* eslint-disable-next-line @next/next/no-img-element -- banner do culto */}
              <img src={o.bannerUrl} alt={`Banner: ${s.name}`} loading="lazy" className={cn("size-full object-cover", o.cancelled && "grayscale")} />
            </a>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {o.cancelled ? (
              <Badge variant="destructive">Não haverá culto</Badge>
            ) : o.dayChange ? (
              <Badge variant="warning">Banner especial</Badge>
            ) : null}
            {dept && (
              <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                {/* eslint-disable-next-line @next/next/no-img-element -- logo local */}
                <img src={dept.logo} alt="" className="size-5 rounded-full border bg-white object-cover" />
                {dept.name}
              </span>
            )}
          </div>
          <h3 className={cn("font-display text-base leading-tight font-extrabold text-primary uppercase", o.cancelled && "line-through")}>
            {s.name}
          </h3>
          <p className="text-sm first-letter:uppercase">{date}</p>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="size-3.5" aria-hidden /> {time} · {describeRecurrence(s)}
          </p>
          {!o.cancelled && (
            <div className="mt-auto flex gap-2 pt-1">
              <Button size="sm" className="flex-1 bg-[#1f9d55] text-white hover:bg-[#1a8a4a]" onClick={share} disabled={sharing}>
                {o.bannerUrl ? <Share2 /> : <WhatsAppIcon />} {sharing ? "Preparando…" : "Compartilhar"}
              </Button>
            </div>
          )}
        </div>
      </div>

      {canEdit && !editing && (
        <div className="flex flex-wrap gap-1 border-t px-2 py-1.5">
          {!o.cancelled && (
            <Button variant="ghost" size="sm" className="flex-1" onClick={() => setEditing(true)}>
              <ImagePlus /> Trocar banner
            </Button>
          )}
          {o.dayChange ? (
            <Button
              variant="ghost"
              size="sm"
              className="flex-1"
              disabled={pending}
              onClick={() => run(() => undoChange(o.dayChange!.id))}
            >
              <RotateCcw /> {o.cancelled ? "Haverá culto" : "Voltar ao padrão"}
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 text-destructive"
              disabled={pending}
              onClick={() =>
                run(
                  () => cancelService({ scheduleId: s.id, date: o.date }),
                  `Marcar que NÃO haverá ${s.name} em ${shortDate(o.date)}?`,
                )
              }
            >
              <Ban /> Não haverá culto
            </Button>
          )}
          {!o.dayChange && o.permanentChange?.starts_on === o.date && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              disabled={pending}
              onClick={() =>
                run(() => undoChange(o.permanentChange!.id), "Desfazer a troca e voltar ao banner anterior para as próximas datas?")
              }
            >
              <RotateCcw /> Desfazer troca (a partir de {shortDate(o.date)})
            </Button>
          )}
        </div>
      )}

      {canEdit && editing && (
        <div className="space-y-3 border-t bg-secondary/50 p-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Novo banner para {s.name}</p>
            <Button variant="ghost" size="icon" aria-label="Fechar" onClick={closeEditor} disabled={pending}>
              <X />
            </Button>
          </div>
          {newBanner ? (
            // eslint-disable-next-line @next/next/no-img-element -- prévia
            <img src={newBanner} alt="Prévia do novo banner" className="mx-auto max-h-72 rounded-lg object-contain" />
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="flex h-28 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input bg-white text-sm text-muted-foreground"
            >
              <ImagePlus className="size-6" aria-hidden />
              {uploading ? "Enviando imagem…" : "Escolher imagem"}
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPick} />
          {newBanner && (
            <div className="grid gap-2">
              <Button
                disabled={busy}
                onClick={() => run(() => changeBanner({ scheduleId: s.id, date: o.date, mode: "dia", bannerUrl: newBanner }))}
              >
                Usar só em {shortDate(o.date)}
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => run(() => changeBanner({ scheduleId: s.id, date: o.date, mode: "daqui", bannerUrl: newBanner }))}
              >
                Usar de {shortDate(o.date)} em diante
              </Button>
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => fileRef.current?.click()}>
                Escolher outra imagem
              </Button>
            </div>
          )}
        </div>
      )}
      {error && <p className="px-3 pb-3 text-sm text-destructive">{error}</p>}
    </article>
  );
}
