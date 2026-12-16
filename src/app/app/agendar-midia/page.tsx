import { Suspense } from "react";

import { BookingCard, type BookingView } from "@/components/briefing/booking-card";
import { requireProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { MediaAvailability, MediaBooking } from "@/types/database";

import { BookingFlow } from "./booking-flow";

export const metadata = { title: "Agendar com a Mídia" };

async function Agendar() {
  const me = await requireProfile(["leader"]);
  const supabase = await createClient();
  const now = new Date();
  const until = new Date(now.getTime() + 29 * 86_400_000);
  const [windowsRes, busyRes, mineRes] = await Promise.all([
    supabase.from("media_availability").select("*").eq("is_active", true),
    supabase.rpc("media_busy_slots", { _from: now.toISOString(), _to: until.toISOString() }),
    supabase
      .from("media_bookings")
      .select("*")
      .eq("requester_id", me.id)
      .eq("status", "confirmed")
      .gte("ends_at", now.toISOString())
      .order("starts_at"),
  ]);
  const mine: BookingView[] = ((mineRes.data ?? []) as MediaBooking[]).map((b) => ({ ...b, localDate: churchToday(new Date(b.starts_at)) }));

  return (
    <div className="space-y-6">
      <BookingFlow
        windows={(windowsRes.data ?? []) as MediaAvailability[]}
        busy={(busyRes.data ?? []) as { starts_at: string; ends_at: string }[]}
        today={churchToday(now)}
        nowIso={now.toISOString()}
        myDepartments={me.departments ?? []}
      />
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-primary">Meus agendamentos ({mine.length})</h2>
        {mine.length === 0 ? (
          <p className="rounded-2xl bg-white/80 p-5 text-center text-sm text-muted-foreground">Nenhum agendamento.</p>
        ) : (
          mine.map((b) => <BookingCard key={b.id} booking={b} canCancel />)
        )}
      </section>
    </div>
  );
}

export default function AgendarMidiaPage() {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Agendar com a Mídia</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Agendar />
      </Suspense>
    </div>
  );
}
