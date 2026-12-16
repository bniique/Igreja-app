"use client";

import { useState, useTransition } from "react";
import { CalendarDays, ChevronDown, MessageSquare, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { addComment, cancelRequest, setRequestStatus } from "@/app/app/solicitacoes/actions";
import { REQUEST_STATUS_LABELS } from "@/lib/admin-requests";
import { formatLongDate } from "@/lib/dates";
import { getDepartment } from "@/lib/departments";
import { cn } from "@/lib/utils";
import type { AdminRequest, AdminRequestNote, RequestStatus } from "@/types/database";

export type NoteView = AdminRequestNote & { author?: { full_name: string } | null };
export type AdminRequestView = AdminRequest & { requester?: { full_name: string } | null; notes: NoteView[] };

const VARIANT: Record<RequestStatus, "warning" | "default" | "destructive" | "secondary"> = {
  pending: "warning",
  approved: "default",
  rejected: "destructive",
  completed: "secondary",
};

const stamp = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export function AdminRequestCard({
  request: r,
  mode,
  meId,
}: {
  request: AdminRequestView;
  mode: "admin" | "leader" | "viewer";
  meId: string;
}) {
  const [open, setOpen] = useState(r.status === "pending" && mode === "admin");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const dept = getDepartment(r.department);

  function run(action: () => Promise<{ ok: boolean; error?: string }>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setError(null);
    startTransition(async () => {
      const res = await action();
      if (!res.ok) setError(res.error ?? "Erro.");
      else setNote("");
    });
  }

  const nextActions: { status: RequestStatus; label: string; variant?: "outline" | "destructive" }[] =
    r.status === "pending"
      ? [
          { status: "approved", label: "Aprovar" },
          { status: "rejected", label: "Recusar", variant: "destructive" },
        ]
      : r.status === "approved"
        ? [
            { status: "completed", label: "Marcar como concluída" },
            { status: "pending", label: "Voltar para pendente", variant: "outline" },
          ]
        : [{ status: "pending", label: "Reabrir", variant: "outline" }];

  return (
    <article className="rounded-2xl border bg-white shadow-sm">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        {dept ? (
          // eslint-disable-next-line @next/next/no-img-element -- logo local
          <img src={dept.logo} alt="" className="size-9 shrink-0 rounded-full border bg-white object-cover" />
        ) : (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
            {r.department.slice(0, 2).toUpperCase()}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <Badge variant={VARIANT[r.status]}>{REQUEST_STATUS_LABELS[r.status]}</Badge>
            <Badge variant="outline">{r.category}</Badge>
          </span>
          <span className="mt-1 block font-semibold">{r.title}</span>
          <span className="block text-xs text-muted-foreground">
            {dept?.name ?? r.department}
            {r.requester?.full_name ? ` · ${r.requester.full_name}` : ""} · {stamp.format(new Date(r.created_at))}
          </span>
        </span>
        <ChevronDown className={cn("mt-2 size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden />
      </button>

      {open && (
        <div className="space-y-3 border-t px-4 pt-3 pb-4">
          <p className="text-sm whitespace-pre-line">{r.details}</p>
          {r.requested_date && (
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground first-letter:uppercase">
              <CalendarDays className="size-3.5" aria-hidden /> Para: {formatLongDate(r.requested_date)}
            </p>
          )}

          {r.notes.length > 0 && (
            <ol className="space-y-2 border-l-2 border-secondary pl-3">
              {r.notes.map((n) => (
                <li key={n.id} className="text-sm">
                  <p className="text-xs text-muted-foreground">
                    {stamp.format(new Date(n.created_at))} · {n.author_id === meId ? "Você" : (n.author?.full_name ?? "Administração")}
                  </p>
                  {n.to_status && (
                    <p className="font-semibold">
                      {n.from_status ? `${REQUEST_STATUS_LABELS[n.from_status]} → ` : ""}
                      {REQUEST_STATUS_LABELS[n.to_status]}
                    </p>
                  )}
                  {n.note && <p className="whitespace-pre-line">{n.note}</p>}
                </li>
              ))}
            </ol>
          )}

          {mode !== "viewer" && (
            <div className="space-y-2">
              <Textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={1000}
                placeholder={mode === "admin" ? "Observação (vai para o histórico)" : "Mensagem para a administração"}
              />
              {mode === "admin" ? (
                <div className="grid gap-2">
                  {nextActions.map((a) => (
                    <Button key={a.status} variant={a.variant} disabled={pending} onClick={() => run(() => setRequestStatus(r.id, a.status, note))}>
                      {a.label}
                    </Button>
                  ))}
                  <Button variant="ghost" disabled={pending || note.trim().length < 2} onClick={() => run(() => addComment(r.id, note))}>
                    <MessageSquare /> Só comentar
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" disabled={pending || note.trim().length < 2} onClick={() => run(() => addComment(r.id, note))}>
                    <MessageSquare /> Enviar
                  </Button>
                  {r.status === "pending" && (
                    <Button
                      variant="ghost"
                      className="text-destructive"
                      disabled={pending}
                      onClick={() => run(() => cancelRequest(r.id), "Cancelar esta solicitação?")}
                    >
                      <Trash2 /> Cancelar
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      )}
    </article>
  );
}
