import { EventCard } from "@/components/agenda/event-card";
import { conflictsFor, type EventWithRequester } from "@/lib/agenda";
import { canSeeEverything, hasRole } from "@/lib/auth/roles";
import { churchToday } from "@/lib/dates";
import { addDays } from "@/lib/services";
import { loadOccurrences } from "@/lib/services-data";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

const SELECT = "*, requester:profiles!calendar_events_requester_id_fkey(full_name)";

/**
 * Parte da agenda dentro da Programação:
 *  - líder: os eventos que ele marcou (pode alterar/excluir)
 *  - mídia e pastor: choques de data (mesmo dia e turno)
 */
export async function AgendaSection({ me }: { me: Pick<Profile, "id" | "roles"> }) {
  const isLeader = hasRole(me.roles, "leader");
  const media = hasRole(me.roles, "media");
  const watchesClashes = media || canSeeEverything(me.roles);
  if (!isLeader && !watchesClashes) return null;

  const today = churchToday();
  const supabase = await createClient();
  const sections: React.ReactNode[] = [];

  if (watchesClashes) {
    const { data } = await supabase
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
    const clashes = events.map((e) => ({ e, c: conflictsFor(e, events, occurrences) })).filter((x) => x.c.length > 0);
    sections.push(
      <section key="choques" className="space-y-3">
        <h2 className="text-sm font-bold text-primary">⚠️ Choques de data ({clashes.length})</h2>
        {clashes.length === 0 ? (
          <p className="rounded-2xl bg-white/80 p-4 text-center text-sm text-muted-foreground">Nenhum choque daqui pra frente. 🙌</p>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">Dois eventos (ou um evento e um culto) no mesmo dia e turno. Combine com os líderes.</p>
            {clashes.map(({ e, c }) => (
              <EventCard key={e.id} event={e} canManage={media || e.requester_id === me.id} conflicts={c} />
            ))}
          </>
        )}
      </section>,
    );
  }

  if (isLeader) {
    const { data } = await supabase
      .from("calendar_events")
      .select("*")
      .eq("requester_id", me.id)
      .gte("event_date", today)
      .order("event_date");
    const mine = (data ?? []) as EventWithRequester[];
    sections.push(
      <section key="meus" className="space-y-3">
        <h2 className="text-sm font-bold text-primary">Meus eventos marcados</h2>
        {mine.length === 0 ? (
          <p className="rounded-2xl bg-white/80 p-4 text-center text-sm text-muted-foreground">Você ainda não marcou nenhum evento.</p>
        ) : (
          mine.map((e) => <EventCard key={e.id} event={e} canManage />)
        )}
      </section>,
    );
  }

  return <div className="mt-6 space-y-6">{sections}</div>;
}
