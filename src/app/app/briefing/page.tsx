import { Suspense } from "react";

import type { MuralRequestView } from "@/components/avisos/mural-request-card";
import type { BookingView } from "@/components/briefing/booking-card";
import type { RequestView } from "@/components/briefing/request-card";
import { LEAD_DAYS } from "@/lib/briefing";
import { withSignedPreviews } from "@/lib/briefing-data";
import { hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { churchNowTime, churchToday } from "@/lib/dates";
import { addDays } from "@/lib/services";
import { createClient } from "@/lib/supabase/server";
import type { MediaAvailability, MediaBooking } from "@/types/database";

import { LeaderBriefing } from "./leader-briefing";

export const metadata = { title: "Pedidos e Agenda da Mídia" };

/** Horários livres da mídia e agendamentos da pessoa (agendar é só para líderes). */
async function loadBooking(supabase: Awaited<ReturnType<typeof createClient>>, meId: string) {
  const now = new Date();
  const until = new Date(now.getTime() + 29 * 86_400_000);
  const [windowsRes, busyRes, mineRes] = await Promise.all([
    supabase.from("media_availability").select("*").eq("is_active", true),
    supabase.rpc("media_busy_slots", { _from: now.toISOString(), _to: until.toISOString() }),
    supabase
      .from("media_bookings")
      .select("*")
      .eq("requester_id", meId)
      .eq("status", "confirmed")
      .gte("ends_at", now.toISOString())
      .order("starts_at"),
  ]);
  return {
    windows: (windowsRes.data ?? []) as MediaAvailability[],
    busy: (busyRes.data ?? []) as { starts_at: string; ends_at: string }[],
    mine: ((mineRes.data ?? []) as MediaBooking[]).map((b): BookingView => ({ ...b, localDate: churchToday(new Date(b.starts_at)) })),
    nowIso: now.toISOString(),
  };
}

async function Briefing({ searchParams }: { searchParams: Promise<{ novo?: string }> }) {
  const me = await requireProfile(["leader", "office"]);
  const { novo } = await searchParams;
  const today = churchToday();
  const supabase = await createClient();
  const [reqRes, avisosRes, booking] = await Promise.all([
    supabase.from("media_requests").select("*").eq("requester_id", me.id).gte("event_date", addDays(today, -60)).order("event_date"),
    supabase.from("mural_requests").select("*").eq("requester_id", me.id).order("created_at", { ascending: false }).limit(40),
    hasRole(me.roles, "leader") ? loadBooking(supabase, me.id) : Promise.resolve(null),
  ]);
  if (reqRes.error) return <p className="text-sm text-destructive">Não foi possível carregar (código: {reqRes.error.code}).</p>;
  const requests = await withSignedPreviews(supabase, (reqRes.data ?? []) as RequestView[]);
  return (
    <LeaderBriefing
      requests={requests}
      avisos={(avisosRes.data ?? []) as MuralRequestView[]}
      today={today}
      nowTime={churchNowTime()}
      minNormalDate={addDays(today, LEAD_DAYS)}
      myDepartments={me.departments ?? []}
      booking={booking}
      initialKind={novo === "agendar" && booking ? "agendar" : null}
    />
  );
}

export default function BriefingPage({ searchParams }: { searchParams: Promise<{ novo?: string }> }) {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Pedidos e Agenda da Mídia</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Briefing searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
