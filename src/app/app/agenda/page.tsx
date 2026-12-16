import { Suspense } from "react";
import Link from "next/link";
import { CalendarDays, Plus } from "lucide-react";

import { EventCard } from "@/components/agenda/event-card";
import { Button } from "@/components/ui/button";
import { conflictsFor, type EventWithRequester } from "@/lib/agenda";
import { canSeeEverything, hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";
import { addDays } from "@/lib/services";
import { loadOccurrences } from "@/lib/services-data";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Pedidos de Data" };

const SELECT = "*, requester:profiles!calendar_events_requester_id_fkey(full_name)";

function Section({ title, empty, children }: { title: string; empty: string; children: React.ReactNode[] }) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-bold text-primary">{title}</h2>
      {children.length === 0 ? (
        <p className="rounded-2xl bg-white/80 p-5 text-center text-sm text-muted-foreground">{empty}</p>
      ) : (
        children
      )}
    </section>
  );
}

async function Agenda() {
  const me = await requireProfile(["leader", "pastor"]);
  const isAdmin = hasRole(me.roles, "admin");
  const seesAll = canSeeEverything(me.roles);
  const today = churchToday();
  const supabase = await createClient();

  const actions = (
    <div className="mb-4 grid gap-2">
      {hasRole(me.roles, "leader") && (
        <Button asChild size="lg">
          <Link href="/app/agenda/nova">
            <Plus /> {isAdmin ? "Adicionar evento" : "Pedir uma data"}
          </Link>
        </Button>
      )}
      <Button asChild variant="outline">
        <Link href="/app/cultos">
          <CalendarDays /> Ver calendário
        </Link>
      </Button>
    </div>
  );

  if (!seesAll) {
    const { data, error } = await supabase
      .from("calendar_events")
      .select(SELECT)
      .eq("requester_id", me.id)
      .gte("event_date", addDays(today, -30))
      .order("event_date");
    const mine = (data ?? []) as EventWithRequester[];
    return (
      <>
        {actions}
        {error ? (
          <p className="text-sm text-destructive">Não foi possível carregar (código: {error.code}).</p>
        ) : (
          <Section title="Meus pedidos" empty="Você ainda não pediu nenhuma data.">
            {mine.map((e) => (
              <EventCard key={e.id} event={{ ...e, requester: null }} canManage={false} />
            ))}
          </Section>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          Precisa mudar ou cancelar um pedido? Fale com a administração.
        </p>
      </>
    );
  }

  const { data, error } = await supabase
    .from("calendar_events")
    .select(SELECT)
    .gte("event_date", today)
    .order("event_date")
    .order("shift")
    .limit(300);
  const events = (data ?? []) as EventWithRequester[];
  const lastDate = events.reduce((max, e) => (e.event_date > max ? e.event_date : max), today);
  const services = await loadOccurrences(today, lastDate < addDays(today, 400) ? lastDate : addDays(today, 400));
  const occurrences = services.ok ? services.occurrences : [];

  const pending = events.filter((e) => e.status === "requested");
  const approved = events.filter((e) => e.status === "approved");

  return (
    <>
      {actions}
      {error && <p className="mb-3 text-sm text-destructive">Não foi possível carregar (código: {error.code}).</p>}
      {!isAdmin && (
        <p className="mb-4 rounded-xl bg-white/80 p-3 text-xs text-muted-foreground">
          Acesso de pastor: você vê todos os pedidos e eventos, inclusive os reservados. Só a administração aprova ou altera.
        </p>
      )}
      <div className="space-y-6">
        <Section title={`Aguardando aprovação (${pending.length})`} empty="Nenhum pedido aguardando.">
          {pending.map((e) => (
            <EventCard key={e.id} event={e} canManage={isAdmin} conflicts={conflictsFor(e, events, occurrences)} />
          ))}
        </Section>
        <Section title="Próximos eventos aprovados" empty="Nenhum evento aprovado daqui pra frente.">
          {approved.map((e) => (
            <EventCard key={e.id} event={e} canManage={isAdmin} conflicts={conflictsFor(e, events, occurrences)} />
          ))}
        </Section>
      </div>
    </>
  );
}

export default function AgendaPage() {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Pedidos de Data</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Agenda />
      </Suspense>
    </div>
  );
}
