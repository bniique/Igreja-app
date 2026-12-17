import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";
import { addDays } from "@/lib/services";
import { loadOccurrences } from "@/lib/services-data";
import { createClient } from "@/lib/supabase/server";
import type { Announcement, CalendarEvent } from "@/types/database";

import { AgendaSection } from "./agenda-section";
import { CalendarView } from "./calendar-view";

export const metadata = { title: "Programação" };

/** Quantos meses à frente dá para ver/programar. */
const MONTHS_AHEAD = 12;

const monthFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" });

function monthKey(iso: string) {
  return iso.slice(0, 7);
}

function shiftMonth(key: string, delta: number) {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

function lastDayOfMonth(key: string) {
  return addDays(`${shiftMonth(key, 1)}-01`, -1);
}

async function Cultos({ searchParams }: { searchParams: PageProps<"/app/cultos">["searchParams"] }) {
  const [me, params] = await Promise.all([requireProfile(), searchParams]);
  const canEdit = hasRole(me.roles, "media");
  const today = churchToday();
  const first = monthKey(today);
  const last = shiftMonth(first, MONTHS_AHEAD);

  const asked = typeof params.mes === "string" && /^\d{4}-\d{2}$/.test(params.mes) ? params.mes : first;
  const month = asked < first ? first : asked > last ? last : asked;
  const from = `${month}-01`;
  const to = lastDayOfMonth(month);

  const supabase = await createClient();
  const [result, eventsRes, agendaRes] = await Promise.all([
    loadOccurrences(from, to),
    supabase.from("announcements").select("*").gte("event_date", from).lte("event_date", to).order("event_time"),
    // a política do banco já esconde os eventos reservados de quem não é do departamento
    supabase.from("calendar_events").select("*").eq("status", "approved").gte("event_date", from).lte("event_date", to).order("shift"),
  ]);

  return (
    <>
      {hasRole(me.roles, "leader") && (
        <Button asChild className="mb-3 w-full">
          <Link href="/app/agenda/nova">
            <Plus /> Marcar evento do departamento
          </Link>
        </Button>
      )}
      {canEdit && (
        <p className="mb-3 rounded-xl bg-white/80 p-3 text-xs text-muted-foreground">
          Toque num dia para ver o que tem. Para mudar um banner, toque em <b>Trocar banner</b> e escolha se vale{" "}
          <b>só naquele dia</b> ou <b>daquele dia em diante</b>.
        </p>
      )}
      {!result.ok ? (
        <p className="rounded-2xl bg-white/80 p-6 text-center text-sm text-destructive">
          Não foi possível carregar a programação (código: {result.code}).
        </p>
      ) : (
        <CalendarView
          key={month}
          month={month}
          label={monthFmt.format(new Date(`${month}-15T12:00:00Z`))}
          today={today}
          prevHref={month > first ? `/app/cultos?mes=${shiftMonth(month, -1)}` : null}
          nextHref={month < last ? `/app/cultos?mes=${shiftMonth(month, 1)}` : null}
          occurrences={result.occurrences}
          announcements={((eventsRes.data ?? []) as Announcement[]).filter((a) => a.show_on_mural !== false)}
          events={(agendaRes.data ?? []) as CalendarEvent[]}
          canEdit={canEdit}
          isAdmin={hasRole(me.roles, "media")}
          meId={me.id}
        />
      )}
      <AgendaSection me={me} />
    </>
  );
}

export default function CultosPage({ searchParams }: PageProps<"/app/cultos">) {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Programação</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Cultos searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
