import { Suspense } from "react";

import { BookingCard, type BookingView } from "@/components/briefing/booking-card";
import { hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Agendamentos da mídia" };

async function Agendamentos() {
  const me = await requireProfile(["media", "pastor"]);
  const supabase = await createClient();
  const since = `${churchToday()}T00:00:00-03:00`;
  const { data, error } = await supabase
    .from("media_bookings")
    .select("*, requester:profiles!media_bookings_requester_id_fkey(full_name)")
    .eq("status", "confirmed")
    .gte("starts_at", since)
    .order("starts_at")
    .limit(200);
  if (error) return <p className="text-sm text-destructive">Não foi possível carregar (código: {error.code}).</p>;
  const list: BookingView[] = ((data ?? []) as BookingView[]).map((b) => ({ ...b, localDate: churchToday(new Date(b.starts_at)) }));
  if (list.length === 0) {
    return <p className="rounded-2xl bg-white/80 p-6 text-center text-sm text-muted-foreground">Nenhum agendamento daqui pra frente.</p>;
  }
  const canCancel = hasRole(me.roles, "media");
  return (
    <div className="space-y-3">
      {list.map((b) => (
        <BookingCard key={b.id} booking={b} canCancel={canCancel} />
      ))}
    </div>
  );
}

export default function AgendamentosPage() {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Agendamentos</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Agendamentos />
      </Suspense>
    </div>
  );
}
