"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, CalendarDays, Check, Megaphone, PartyPopper, X } from "lucide-react";

import { MuralRequestCard, type MuralRequestView } from "@/components/avisos/mural-request-card";
import { BookingCard, type BookingView } from "@/components/briefing/booking-card";
import { RequestCard, type RequestView } from "@/components/briefing/request-card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { MediaAvailability } from "@/types/database";

import { AvisoForm } from "./aviso-form";
import { BookingFlow } from "./booking-flow";
import { BriefingForm } from "./briefing-form";

type Kind = "festividade" | "evento" | "aviso" | "agendar";

type BookingData = {
  windows: MediaAvailability[];
  busy: { starts_at: string; ends_at: string }[];
  mine: BookingView[];
  nowIso: string;
};

const KINDS: { value: Kind; label: string; hint: string; icon: typeof PartyPopper }[] = [
  { value: "festividade", label: "Festividade", hint: "Arte + divulgação, com tema e convidados", icon: PartyPopper },
  { value: "evento", label: "Evento", hint: "Arte, fotos ou vídeo de um evento", icon: CalendarDays },
  { value: "aviso", label: "Aviso", hint: "Recado rápido no mural e/ou no púlpito", icon: Megaphone },
  { value: "agendar", label: "Agendar horário", hint: "Gravação, sessão de fotos ou reunião com a mídia", icon: CalendarClock },
];

export function LeaderBriefing(props: {
  requests: RequestView[];
  avisos: MuralRequestView[];
  minNormalDate: string;
  today: string;
  nowTime: string;
  myDepartments: string[];
  /** Só para líderes (agendar com a mídia); null para o administrativo. */
  booking: BookingData | null;
  initialKind: Kind | null;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<Kind | null>(props.initialKind);
  const [sent, setSent] = useState<string | null>(null);
  const kinds = KINDS.filter((k) => k.value !== "agendar" || props.booking);
  const active = props.requests.filter((r) => r.status !== "delivered");
  const done = props.requests.filter((r) => r.status === "delivered");
  const pendingAvisos = props.avisos.filter((a) => a.status === "pending");
  const doneAvisos = props.avisos.filter((a) => a.status !== "pending").slice(0, 10);

  function onDone(message = "Pedido enviado! A mídia já pode ver.") {
    setKind(null);
    setSent(message);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {sent && (
        <p className="flex items-center gap-2 rounded-xl bg-primary/10 p-3 text-sm text-primary">
          <Check className="size-4" /> {sent}
        </p>
      )}
      {kind === null ? (
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-primary">O que você precisa?</h2>
          <div className="grid gap-2">
            {kinds.map((k) => (
              <button
                key={k.value}
                type="button"
                onClick={() => { setKind(k.value); setSent(null); }}
                className="flex items-center gap-3 rounded-xl border bg-white p-3 text-left shadow-sm active:bg-secondary"
              >
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <k.icon className="size-5" />
                </span>
                <span>
                  <span className="block font-semibold">{k.label}</span>
                  <span className="block text-xs text-muted-foreground">{k.hint}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <>
          <div className="flex items-center gap-2">
            <p className="flex-1 font-display text-base font-extrabold text-primary uppercase">
              {KINDS.find((k) => k.value === kind)?.label}
            </p>
            <Button variant="outline" size="sm" onClick={() => setKind(null)}>
              <X /> Fechar
            </Button>
          </div>
          {kind === "agendar" ? (
            props.booking && <BookingFlow
              windows={props.booking.windows}
              busy={props.booking.busy}
              today={props.today}
              nowIso={props.booking.nowIso}
              myDepartments={props.myDepartments}
              onDone={() => onDone("Agendado! A mídia já foi avisada.")}
            />
          ) : kind === "aviso" ? (
            <AvisoForm myDepartments={props.myDepartments} onDone={() => onDone()} />
          ) : (
            <BriefingForm
              key={kind}
              kind={kind}
              minNormalDate={props.minNormalDate}
              today={props.today}
              nowTime={props.nowTime}
              myDepartments={props.myDepartments}
              onDone={() => onDone()}
            />
          )}
        </>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-bold text-primary">Em andamento ({active.length + pendingAvisos.length})</h2>
        {active.length + pendingAvisos.length === 0 ? (
          <p className="rounded-2xl bg-white/80 p-5 text-center text-sm text-muted-foreground">Nenhum pedido em andamento.</p>
        ) : (
          <>
            {active.map((r) => <RequestCard key={r.id} request={r} mode="leader" />)}
            {pendingAvisos.map((a) => <MuralRequestCard key={a.id} request={a} mode="office" />)}
          </>
        )}
      </section>
      {props.booking && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-primary">Meus agendamentos ({props.booking.mine.length})</h2>
          {props.booking.mine.length === 0 ? (
            <p className="rounded-2xl bg-white/80 p-5 text-center text-sm text-muted-foreground">Nenhum agendamento.</p>
          ) : (
            props.booking.mine.map((b) => <BookingCard key={b.id} booking={b} canCancel />)
          )}
        </section>
      )}
      {(done.length > 0 || doneAvisos.length > 0) && (
        <section className={cn("space-y-3")}>
          <h2 className="text-sm font-bold text-primary">Concluídos</h2>
          {done.map((r) => <RequestCard key={r.id} request={r} mode="leader" />)}
          {doneAvisos.map((a) => <MuralRequestCard key={a.id} request={a} mode="viewer" />)}
        </section>
      )}
    </div>
  );
}
