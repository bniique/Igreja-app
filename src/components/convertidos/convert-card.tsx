"use client";

import { useState, useTransition } from "react";
import { ChevronDown, Home, MapPin, Trash2 } from "lucide-react";

import { deleteConvert, updateFollowUp } from "@/app/app/convertidos/actions";
import { WhatsAppIcon } from "@/components/app/whatsapp-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CONVERT_STATUS_LABELS, CONVERT_STATUS_ORDER, DECISION_LABELS, formatPhone, whatsappLink } from "@/lib/converts";
import { cn } from "@/lib/utils";
import type { ConvertStatus, NewConvert } from "@/types/database";
import { firstName as getFirstName } from "@/lib/names";

export type ConvertView = NewConvert & { registrar?: { full_name: string } | null };

const dateFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" });

export function ConvertCard({ convert: c, canEdit }: { convert: ConvertView; canEdit: boolean }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<ConvertStatus>(c.status);
  const [notes, setNotes] = useState(c.followup_notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const firstName = getFirstName(c.full_name);
  const greeting = `Olá, ${firstName}! Paz do Senhor! Aqui é da AD Belém Jardim Monte Alegre - Setor 06. Ficamos muito felizes com a sua decisão no culto. Podemos conversar?`;

  return (
    <article className="rounded-2xl border bg-white shadow-sm">
      <button type="button" className="flex w-full items-start gap-2 p-4 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={c.decision === "accepted" ? "default" : "secondary"}>{DECISION_LABELS[c.decision]}</Badge>
            {c.wants_visit && <Badge variant="warning"><Home className="size-3" /> Quer visita</Badge>}
          </div>
          <p className="mt-1 font-semibold">{c.full_name}</p>
          <p className="text-xs text-muted-foreground">
            Culto de {dateFmt.format(new Date(`${c.service_date}T12:00:00Z`))} · {CONVERT_STATUS_LABELS[c.status]}
          </p>
        </div>
        <ChevronDown className={cn("mt-1 size-4 shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-3 border-t p-4">
          {c.phone && (
            <div className="flex items-center gap-2">
              <span className="flex-1 text-sm">{formatPhone(c.phone)}</span>
              <Button asChild size="sm" variant="outline">
                <a href={whatsappLink(c.phone, greeting)} target="_blank" rel="noopener noreferrer">
                  <WhatsAppIcon /> Chamar
                </a>
              </Button>
            </div>
          )}
          {(c.neighborhood || c.city) && (
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-3.5" /> {[c.neighborhood, c.city].filter(Boolean).join(" · ")}
            </p>
          )}
          {c.prayer_request && (
            <p className="rounded-lg bg-muted/60 p-2 text-sm whitespace-pre-line">🙏 {c.prayer_request}</p>
          )}
          {c.registrar?.full_name && <p className="text-xs text-muted-foreground">Cadastrado por {c.registrar.full_name}</p>}

          {canEdit ? (
            <div className="space-y-2 border-t pt-3">
              <p className="text-sm font-semibold">Acompanhamento</p>
              <div className="flex flex-wrap gap-1.5">
                {CONVERT_STATUS_ORDER.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={status === s}
                    onClick={() => { setStatus(s); setSaved(false); }}
                    className={cn(
                      "rounded-full border-2 px-3 py-1 text-xs font-semibold",
                      status === s ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
                    )}
                  >
                    {CONVERT_STATUS_LABELS[s]}
                  </button>
                ))}
              </div>
              <Textarea
                rows={3}
                value={notes}
                onChange={(e) => { setNotes(e.target.value); setSaved(false); }}
                placeholder="Anotações (ligações, visita, classe de novos convertidos…)"
              />
              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      setError(null);
                      const r = await updateFollowUp(c.id, status, notes);
                      if (r.ok) setSaved(true);
                      else setError(r.error);
                    })
                  }
                >
                  {saved ? "Salvo ✓" : "Salvar"}
                </Button>
                <Button
                  variant="ghost"
                  className="text-destructive"
                  disabled={pending}
                  aria-label="Excluir"
                  onClick={() => {
                    if (!window.confirm(`Excluir o cadastro de ${c.full_name}?`)) return;
                    startTransition(async () => {
                      const r = await deleteConvert(c.id);
                      if (!r.ok) setError(r.error);
                    });
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          ) : (
            c.followup_notes && <p className="border-t pt-3 text-sm whitespace-pre-line">{c.followup_notes}</p>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      )}
    </article>
  );
}
