"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { AlertTriangle, Clock, Lock, Pencil, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { deleteEvent } from "@/app/app/agenda/actions";
import { SHIFT_LABELS, type EventWithRequester } from "@/lib/agenda";
import { formatLongDate } from "@/lib/dates";
import { getDepartment } from "@/lib/departments";
import { formatEventTime } from "@/lib/share";

export function EventCard({
  event: e,
  canManage,
  conflicts = [],
}: {
  event: EventWithRequester;
  canManage: boolean;
  conflicts?: string[];
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const dept = getDepartment(e.department);
  const time = formatEventTime(e.start_time);
  const restricted = e.visibility === "departments";

  function run(action: () => Promise<{ ok: boolean; error?: string }>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setError(null);
    startTransition(async () => {
      const r = await action();
      if (!r.ok) setError(r.error ?? "Erro.");
    });
  }

  return (
    <article className="rounded-2xl border bg-white p-4 shadow-sm">
      {restricted && (
        <Badge variant="outline" className="mb-2 gap-1">
          <Lock /> Só {e.visible_to.map((s) => getDepartment(s)?.name ?? s).join(", ")}
        </Badge>
      )}
      <div className="flex items-start gap-2">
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
      {e.requester?.full_name && <p className="mt-2 text-xs text-muted-foreground">Marcado por {e.requester.full_name}</p>}

      {conflicts.length > 0 && (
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
        <div className="mt-3 border-t pt-2">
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
