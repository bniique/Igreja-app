"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ExternalLink, Music, Trash2 } from "lucide-react";

import { moveSetlistItem, removeSetlistItem } from "@/app/app/louvores/actions";
import { Button } from "@/components/ui/button";
import { ACCOMPANIMENT_LABELS, setlistSubtitle, setlistTitle, slideTexts, type SetlistView } from "@/lib/setlist";
import { cn } from "@/lib/utils";

export function SetlistItemCard({ item, position, canManage }: { item: SetlistView; position: number; canManage: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showLyrics, setShowLyrics] = useState(false);
  const slides = slideTexts(item.song?.lyrics_slides);
  const subtitle = setlistSubtitle(item);
  const playback = item.accompaniment_type === "playback";

  function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Erro.");
    });
  }

  return (
    <li className={cn("rounded-xl border bg-white p-3", pending && "opacity-60")}>
      <div className="flex items-start gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
          {position}
        </span>
        <div className="min-w-0 flex-1">
          <p className="leading-tight font-semibold">{setlistTitle(item)}</p>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-bold",
                playback ? "bg-[#A0171E]/10 text-[#A0171E]" : "bg-[#E0A52E]/20 text-[#7a5a12]",
              )}
            >
              {ACCOMPANIMENT_LABELS[item.accompaniment_type]}
            </span>
            {playback && item.playback_url && (
              <a
                href={item.playback_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold text-primary"
              >
                <ExternalLink className="size-3" /> Abrir playback
              </a>
            )}
          </div>
          {item.notes && <p className="mt-1.5 text-sm">{item.notes}</p>}
          {item.creator?.full_name && <p className="mt-1 text-[11px] text-muted-foreground">Enviado por {item.creator.full_name}</p>}
        </div>
      </div>

      {slides.length > 0 && (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => setShowLyrics(!showLyrics)}
            className="flex items-center gap-1 text-xs font-semibold text-primary"
            aria-expanded={showLyrics}
          >
            <Music className="size-3.5" /> Letra ({slides.length} slides)
            <ChevronDown className={cn("size-3.5 transition-transform", showLyrics && "rotate-180")} />
          </button>
          {showLyrics && (
            <div className="mt-2 space-y-2">
              {slides.map((s, i) => (
                <p key={i} className="rounded-lg bg-muted/60 p-2 text-sm whitespace-pre-line">
                  {s}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {canManage && (
        <div className="mt-2 flex gap-1 border-t pt-2">
          <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => moveSetlistItem(item.id, "up"))} aria-label="Subir">
            <ArrowUp />
          </Button>
          <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => moveSetlistItem(item.id, "down"))} aria-label="Descer">
            <ArrowDown />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto text-destructive"
            disabled={pending}
            onClick={() => {
              if (window.confirm("Tirar este louvor da lista?")) run(() => removeSetlistItem(item.id));
            }}
          >
            <Trash2 /> Tirar
          </Button>
        </div>
      )}
      {error && <p className="mt-1 text-sm text-destructive">{error}</p>}
    </li>
  );
}
