"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { AlertTriangle, Check, Clock, Lock, Pencil, Trash2, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { deleteEvent, reviewEvent } from "@/app/app/agenda/actions";
import { SHIFT_LABELS, type EventWithRequester } from "@/lib/agenda";
import { formatLongDate } from "@/lib/dates";
import { getDepartment } from "@/lib/departments";
import { formatEventTime } from "@/lib/share";
import { cn } from "@/lib/utils";

const STATUS: Record<EventWithRequester["status"], { label: string; variant: "warning" | "default" | "destructive" }> = {
  requested: { label: "Aguardando aprovação", variant: "warning" },
  approved: { label: "Aprovado", variant: "default" },
  rejected: { label: "Recusado", variant: "destructive" },
};

export function EventCard({
  event: e,
  canManage,
  conflicts = [],
  showStatus = true,
}: {
  event: EventWithRequester;
  canManage: boolean;
  conflicts?: string[];
  showStatus?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const dept = getDepartment(e.department);
  const time = formatEventTime(e.start_time);
  const restricted = e.visibility === "departments";

  function run(action: () => Promise<{ ok: boolean; error?: string }>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setError(null);
    startTransition(async () => {
      const r = await action();
      if (!r.ok) setError(r.error ?? "Erro.");
      else setRejecting(false);
    });
  }

  return (
    <article className={cn("rounded-2xl border bg-white p-4 shadow-sm", e.status === "rejected" && "opacity-75")}>
      <div className="flex flex-wrap items-center gap-1.5">
        {showStatus && <Badge variant={STATUS[e.status].variant}>{STATUS[e.status].label}</Badge>}
        {restricted && (
          <Badge variant="outline" className="gap-1">
            <Lock /> Só {e.visible_to.map((s) => getDepartment(s)?.name ?? s).join(", ")}
          </Badge>
        )}
      </div>
      <div className="mt-2 flex items-start gap-2">
        {dept && (
          // eslint-disable-next-line @next/next/no-img-element -- logo local
          <img src={dept.logo} alt="" className="size-9 shrink-0 rounded-full border bg-white object-cover" />
        )}
        <div className="min-w-0">
          <h3 className="font-display text-base leading-tight font-extrabold text-primary uppercase">{e.title}</h3>
          <p className="text-xs font-semibold text-muted-foreground">{dept?.name ?? e.department}</p>
        </div>
      </div>
      <p className="mt-2 text-sm first-letter:uppercase">{formatLongDate(e.event_date)}</p>
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Clock className="size-3.5" aria-hidden /> {SHIFT_LABELS[e.shift]}
        {time ? ` · ${time}` : ""}
      </p>
      {e.description && <p className="mt-2 text-sm whitespace-pre-line text-muted-foreground">{e.description}</p>}
      {e.requester?.full_name && <p className="mt-2 text-xs text-muted-foreground">Pedido por {e.requester.full_name}</p>}
      {e.admin_note && (
        <p className="mt-2 rounded-lg bg-secondary p-2 text-xs">
          <b>Administração:</b> {e.admin_note}
        </p>
      )}

      {conflicts.length > 0 && e.status !== "rejected" && (
        <div className="mt-3 rounded-lg border border-warning bg-warning/15 p-2 text-xs">
          <p className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="size-3.5" aria-hidden /> Mesmo dia e turno de:
          </p>
          <ul className="mt-1 list-disc pl-5">
            {conflicts.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      {canManage && (
        <div className="mt-3 space-y-2 border-t pt-3">
          {e.status === "requested" && !rejecting && (
            <div className="grid grid-cols-2 gap-2">
              <Button disabled={pending} onClick={() => run(() => reviewEvent(e.id, "approved", ""))}>
                <Check /> Aprovar
              </Button>
              <Button variant="outline" disabled={pending} onClick={() => setRejecting(true)}>
                <X /> Recusar
              </Button>
            </div>
          )}
          {rejecting && (
            <div className="space-y-2">
              <Textarea
                rows={2}
                value={note}
                onChange={(ev) => setNote(ev.target.value)}
                placeholder="Motivo (opcional) — o líder vai ver"
                maxLength={500}
              />
              <div className="grid grid-cols-2 gap-2">
                <Button variant="ghost" disabled={pending} onClick={() => setRejecting(false)}>
                  Voltar
                </Button>
                <Button variant="destructive" disabled={pending} onClick={() => run(() => reviewEvent(e.id, "rejected", note))}>
                  Confirmar recusa
                </Button>
              </div>
            </div>
          )}
          <div className="flex gap-2">
            <Button asChild variant="ghost" size="sm" className="flex-1">
              <Link href={`/app/agenda/${e.id}/editar`}>
                <Pencil /> Alterar
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 text-destructive"
              disabled={pending}
              onClick={() => run(() => deleteEvent(e.id), `Excluir "${e.title}"? Essa ação não pode ser desfeita.`)}
            >
              <Trash2 /> Excluir
            </Button>
          </div>
        </div>
      )}
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </article>
  );
}
