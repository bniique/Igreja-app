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

export const metadata = { title: "Agenda dos Departamentos" };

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
  const me = await requireProfile(["leader", "pastor", "media"]);
  const canManageAll = hasRole(me.roles, "media");
  const seesAll = canSeeEverything(me.roles) || canManageAll;
  const today = churchToday();
  const supabase = await createClient();

  const actions = (
    <div className="mb-4 grid gap-2">
      {hasRole(me.roles, "leader") && (
        <Button asChild size="lg">
          <Link href="/app/agenda/nova">
            <Plus /> Marcar evento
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

  // Líder: só os próprios eventos (os de todos aparecem no calendário)
  if (!seesAll) {
    const { data, error } = await supabase
      .from("calendar_events")
      .select("*")
      .eq("requester_id", me.id)
      .gte("event_date", today)
      .order("event_date");
    const mine = (data ?? []) as EventWithRequester[];
    return (
      <>
        {actions}
        {error ? (
          <p className="text-sm text-destructive">Não foi possível carregar (código: {error.code}).</p>
        ) : (
          <Section title="Meus eventos" empty="Você ainda não marcou nenhum evento.">
            {mine.map((e) => (
              <EventCard key={e.id} event={e} canManage />
            ))}
          </Section>
        )}
      </>
    );
  }

  // Admin e pastor: tudo, com os choques de data em destaque
  const { data, error } = await supabase
    .from("calendar_events")
    .select(SELECT)
    .gte("event_date", today)
    .neq("status", "rejected")
    .order("event_date")
    .order("shift")
    .limit(300);
  const events = (data ?? []) as EventWithRequester[];
  const lastDate = events.reduce((max, e) => (e.event_date > max ? e.event_date : max), today);
  const services = await loadOccurrences(today, lastDate < addDays(today, 400) ? lastDate : addDays(today, 400));
  const occurrences = services.ok ? services.occurrences : [];
  const withConflicts = events.map((e) => ({ e, c: conflictsFor(e, events, occurrences) }));
  const clashes = withConflicts.filter((x) => x.c.length > 0);

  return (
    <>
      {actions}
      {error && <p className="mb-3 text-sm text-destructive">Não foi possível carregar (código: {error.code}).</p>}
      {!canManageAll && (
        <p className="mb-4 rounded-xl bg-white/80 p-3 text-xs text-muted-foreground">
          Acesso de pastor: você vê todos os eventos, inclusive os reservados.
        </p>
      )}
      <div className="space-y-6">
        {clashes.length > 0 && (
          <Section title={`⚠️ Choques de data (${clashes.length})`} empty="">
            {clashes.map(({ e, c }) => (
              <EventCard key={e.id} event={e} canManage={canManageAll || e.requester_id === me.id} conflicts={c} />
            ))}
          </Section>
        )}
        <Section title="Próximos eventos" empty="Nenhum evento marcado daqui pra frente.">
          {withConflicts.map(({ e, c }) => (
            <EventCard key={e.id} event={e} canManage={canManageAll || e.requester_id === me.id} conflicts={c} />
          ))}
        </Section>
      </div>
    </>
  );
}

export default function AgendaPage() {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Agenda dos Departamentos</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Agenda />
      </Suspense>
    </div>
  );
}
