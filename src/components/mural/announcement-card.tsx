"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CalendarDays, Clock, Mic, Music, BookOpen, Pencil, Share2, Trash2, Images, Clapperboard } from "lucide-react";

import { WhatsAppIcon } from "@/components/app/whatsapp-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { deleteAnnouncement } from "@/app/app/mural/actions";
import { formatLongDate } from "@/lib/dates";
import { buildAnnouncementText, buildGalleryText, formatEventTime, whatsappUrl } from "@/lib/share";
import type { Announcement } from "@/types/database";

function Info({ icon: Icon, children }: { icon: typeof Clock; children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-sm">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** Envia o cartaz + texto pelo menu de compartilhar do celular (quando o aparelho permite arquivos). */
async function shareWithPoster(a: Announcement, text: string) {
  if (!a.poster_url || typeof navigator === "undefined" || !navigator.share) return false;
  try {
    const res = await fetch(a.poster_url);
    const blob = await res.blob();
    const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
    const file = new File([blob], `cartaz.${ext}`, { type: blob.type || "image/jpeg" });
    if (navigator.canShare && !navigator.canShare({ files: [file] })) return false;
    await navigator.share({ files: [file], text });
    return true;
  } catch (err) {
    // cancelado pelo usuário: não abre o WhatsApp por cima
    if (err instanceof DOMException && err.name === "AbortError") return true;
    return false;
  }
}

export function AnnouncementCard({
  announcement: a,
  canEdit,
  variant = "mural",
}: {
  announcement: Announcement;
  canEdit: boolean;
  variant?: "mural" | "galeria";
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const isGallery = variant === "galeria";
  const text = isGallery ? buildGalleryText(a) : buildAnnouncementText(a);
  const time = formatEventTime(a.event_time);
  const date = a.event_date ? formatLongDate(a.event_date) : null;

  function remove() {
    if (!window.confirm(`Excluir "${a.title}" do mural? O cartaz também será apagado.`)) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteAnnouncement(a.id);
      if (!result.ok) setError(result.error);
    });
  }

  async function sharePoster() {
    setSharing(true);
    const shared = await shareWithPoster(a, text);
    setSharing(false);
    if (!shared) window.open(whatsappUrl(text), "_blank", "noopener");
  }

  return (
    <article className="overflow-hidden rounded-2xl border bg-white shadow-sm">
      {a.poster_url && (
        <a href={a.poster_url} target="_blank" rel="noopener" className={isGallery ? "block" : "block bg-secondary"}>
          {/* eslint-disable-next-line @next/next/no-img-element -- cartaz hospedado no Supabase Storage */}
          <img
            src={a.poster_url}
            alt={`Cartaz: ${a.title}`}
            loading="lazy"
            className={isGallery ? "aspect-[16/9] w-full object-cover" : "mx-auto max-h-[32rem] w-full object-contain"}
          />
        </a>
      )}
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {a.is_festivity ? <Badge className="bg-brand-gold text-foreground">Festividade</Badge> : <Badge variant="secondary">Aviso</Badge>}
        </div>
        <h2 className="font-display text-lg leading-tight font-extrabold text-primary uppercase">{a.title}</h2>
        <div className="space-y-1.5">
          {date && (
            <Info icon={CalendarDays}>
              <span className="first-letter:uppercase">{date}</span>
            </Info>
          )}
          {time && <Info icon={Clock}>{time}</Info>}
          {!isGallery && a.theme && <Info icon={BookOpen}>Tema: {a.theme}</Info>}
          {!isGallery && a.preacher && <Info icon={Mic}>Preletor: {a.preacher}</Info>}
          {!isGallery && a.singers && <Info icon={Music}>Cantores: {a.singers}</Info>}
        </div>
        {!isGallery && a.description && <p className="text-sm whitespace-pre-line text-muted-foreground">{a.description}</p>}

        {isGallery && (a.gallery_url || a.reels_url) && (
          <div className="grid grid-cols-2 gap-2">
            {a.gallery_url && (
              <Button asChild variant="outline">
                <a href={a.gallery_url} target="_blank" rel="noopener">
                  <Images /> Ver fotos
                </a>
              </Button>
            )}
            {a.reels_url && (
              <Button asChild variant="outline">
                <a href={a.reels_url} target="_blank" rel="noopener">
                  <Clapperboard /> Ver vídeo
                </a>
              </Button>
            )}
          </div>
        )}

        {(!isGallery || a.gallery_url || a.reels_url) && (
          <div className="flex flex-wrap gap-2 pt-1">
            <Button asChild className="flex-1 bg-[#1f9d55] text-white hover:bg-[#1a8a4a]">
              <a href={whatsappUrl(text)} target="_blank" rel="noopener">
                <WhatsAppIcon /> Compartilhar
              </a>
            </Button>
            {!isGallery && a.poster_url && (
              <Button variant="outline" className="flex-1" onClick={sharePoster} disabled={sharing}>
                <Share2 /> {sharing ? "Preparando…" : "Enviar com cartaz"}
              </Button>
            )}
          </div>
        )}

        {canEdit && (
          <div className="flex gap-2 border-t pt-3">
            <Button asChild variant="ghost" size="sm" className="flex-1">
              <Link href={`/app/mural/${a.id}/editar`}>
                <Pencil /> {isGallery && !a.gallery_url && !a.reels_url ? "Adicionar fotos/vídeo" : "Editar"}
              </Link>
            </Button>
            {!isGallery && (
              <Button variant="ghost" size="sm" className="flex-1 text-destructive" onClick={remove} disabled={pending}>
                <Trash2 /> {pending ? "Excluindo…" : "Excluir"}
              </Button>
            )}
          </div>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    </article>
  );
}
