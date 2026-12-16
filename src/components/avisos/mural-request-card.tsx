"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CalendarDays, Megaphone, X } from "lucide-react";

import { cancelMuralRequest, dismissMuralRequest } from "@/app/app/avisos/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatLongDate } from "@/lib/dates";
import { MURAL_REQUEST_STATUS } from "@/lib/mural-requests";
import type { MuralRequest } from "@/types/database";

export type MuralRequestView = MuralRequest & { requester?: { full_name: string } | null };

const dateTimeFmt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export function MuralRequestCard({ request: r, mode }: { request: MuralRequestView; mode: "office" | "media" | "viewer" }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [dismissing, setDismissing] = useState(false);
  const [note, setNote] = useState("");
  const isPending = r.status === "pending";

  return (
    <article className="rounded-2xl border bg-white p-4 shadow-sm">
      <div className="flex gap-3">
        {r.image_url && (
          // eslint-disable-next-line @next/next/no-img-element -- imagem do pedido
          <img src={r.image_url} alt="" className="size-20 shrink-0 rounded-lg border object-cover" />
        )}
        <div className="min-w-0 flex-1">
          <Badge variant={isPending ? "warning" : r.status === "published" ? "default" : "secondary"}>
            {MURAL_REQUEST_STATUS[r.status]}
          </Badge>
          <p className="mt-1 leading-tight font-semibold">{r.title}</p>
          <p className="text-xs text-muted-foreground">
            {r.requester?.full_name ? `${r.requester.full_name} · ` : ""}
            {dateTimeFmt.format(new Date(r.created_at))}
          </p>
        </div>
      </div>
      <p className="mt-2 text-sm whitespace-pre-line">{r.details}</p>
      {r.event_date && (
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground first-letter:uppercase">
          <CalendarDays className="size-3.5" /> {formatLongDate(r.event_date)}
          {r.event_time ? ` às ${r.event_time.slice(0, 5)}` : ""}
        </p>
      )}
      {r.media_note && <p className="mt-2 rounded-lg bg-muted p-2 text-sm">Mídia: {r.media_note}</p>}

      {mode === "media" && isPending && !dismissing && (
        <div className="mt-3 grid gap-2">
          <Button asChild>
            <Link href={`/app/mural/novo?pedido=${r.id}`}>
              <Megaphone /> Publicar no mural
            </Link>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setDismissing(true)}>
            Não vou publicar…
          </Button>
        </div>
      )}
      {mode === "media" && dismissing && (
        <div className="mt-3 space-y-2">
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Motivo (ex.: já está no mural)" maxLength={500} />
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => setDismissing(false)} disabled={pending}>Voltar</Button>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  setError(null);
                  const res = await dismissMuralRequest(r.id, note);
                  if (!res.ok) setError(res.error);
                })
              }
            >
              Confirmar
            </Button>
          </div>
        </div>
      )}
      {mode === "office" && isPending && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 w-full text-destructive"
          disabled={pending}
          onClick={() => {
            if (!window.confirm("Cancelar este pedido de aviso?")) return;
            startTransition(async () => {
              setError(null);
              const res = await cancelMuralRequest(r.id);
              if (!res.ok) setError(res.error);
            });
          }}
        >
          <X /> Cancelar pedido
        </Button>
      )}
      {error && <p className="mt-1 text-sm text-destructive">{error}</p>}
    </article>
  );
}
