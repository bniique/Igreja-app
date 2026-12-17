"use client";

import { useState, useTransition } from "react";
import { ChevronDown, Trash2 } from "lucide-react";

import { deleteSecretaryMessage, replySecretaryMessage } from "@/app/app/secretaria/actions";
import { WhatsAppIcon } from "@/components/app/whatsapp-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatPhone, whatsappLink } from "@/lib/converts";
import { SECRETARY_STATUS_LABELS } from "@/lib/secretary";
import { cn } from "@/lib/utils";
import type { SecretaryMessage } from "@/types/database";
import { firstName as getFirstName } from "@/lib/names";

export type SecretaryMessageView = SecretaryMessage & { replier?: { full_name: string } | null };

const dateTimeFmt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export function MessageCard({ message: m, mode }: { message: SecretaryMessageView; mode: "office" | "mine" | "viewer" }) {
  const [open, setOpen] = useState(mode === "mine" || m.status === "open");
  const [reply, setReply] = useState(m.reply ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const firstName = getFirstName(m.full_name);

  function save(status: "answered" | "closed" | "open") {
    setError(null);
    startTransition(async () => {
      const r = await replySecretaryMessage(m.id, reply, status);
      if (!r.ok) setError(r.error);
    });
  }

  return (
    <article className={cn("rounded-2xl border bg-white shadow-sm", pending && "opacity-60")}>
      <button type="button" className="flex w-full items-start gap-2 p-4 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={m.status === "open" ? "warning" : m.status === "answered" ? "default" : "secondary"}>
              {SECRETARY_STATUS_LABELS[m.status]}
            </Badge>
            <Badge variant="outline">{m.topic}</Badge>
          </div>
          <p className="mt-1 font-semibold">{mode === "mine" ? m.topic : m.full_name}</p>
          <p className="text-xs text-muted-foreground">{dateTimeFmt.format(new Date(m.created_at))}</p>
        </div>
        <ChevronDown className={cn("mt-1 size-4 shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-3 border-t p-4">
          <p className="text-sm whitespace-pre-line">{m.message}</p>
          {mode !== "mine" && (
            <div className="flex items-center gap-2">
              <span className="flex-1 text-sm text-muted-foreground">{formatPhone(m.phone)}</span>
              <Button asChild size="sm" variant="outline">
                <a
                  href={whatsappLink(m.phone, `Olá, ${firstName}! Paz do Senhor! Aqui é da secretaria da AD Belém Jardim Monte Alegre - Setor 06, sobre sua mensagem (${m.topic}).`)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <WhatsAppIcon /> Chamar
                </a>
              </Button>
            </div>
          )}

          {mode === "office" ? (
            <div className="space-y-2 border-t pt-3">
              <Textarea rows={3} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Resposta (a pessoa vê no app)" />
              <div className="grid grid-cols-2 gap-2">
                <Button disabled={pending} onClick={() => save("answered")}>Responder</Button>
                {m.status === "closed" ? (
                  <Button variant="outline" disabled={pending} onClick={() => save("open")}>Reabrir</Button>
                ) : (
                  <Button variant="outline" disabled={pending} onClick={() => save("closed")}>Encerrar</Button>
                )}
              </div>
            </div>
          ) : (
            m.reply && (
              <div className="rounded-xl bg-primary/5 p-3">
                <p className="text-xs font-semibold text-primary">
                  Resposta da secretaria{m.replier?.full_name ? ` · ${m.replier.full_name}` : ""}
                  {m.replied_at ? ` · ${dateTimeFmt.format(new Date(m.replied_at))}` : ""}
                </p>
                <p className="mt-1 text-sm whitespace-pre-line">{m.reply}</p>
              </div>
            )
          )}

          {(mode === "office" || (mode === "mine" && m.status === "open")) && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-destructive"
              disabled={pending}
              onClick={() => {
                if (!window.confirm("Apagar esta mensagem?")) return;
                startTransition(async () => {
                  const r = await deleteSecretaryMessage(m.id);
                  if (!r.ok) setError(r.error);
                });
              }}
            >
              <Trash2 /> Apagar
            </Button>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      )}
    </article>
  );
}
