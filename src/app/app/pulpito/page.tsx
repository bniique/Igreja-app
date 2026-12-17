import { Suspense } from "react";

import { PulpitAnnouncements, type PulpitAnnouncement } from "@/components/visitors/pulpit-announcements";
import { ShareWithPulpit } from "@/components/visitors/share-with-pulpit";
import { VisitorsLive } from "@/components/visitors/visitors-live";
import { requireProfile } from "@/lib/auth/session";
import { churchToday, formatLongDate } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { Visitor } from "@/types/database";

export const metadata = { title: "Visão de Púlpito" };

async function Pulpit() {
  await requireProfile(["leader", "reception", "pastor"]);
  const today = churchToday();
  const supabase = await createClient();
  const [{ data }, avisos] = await Promise.all([
    supabase.from("visitors").select("*").eq("service_date", today).order("created_at"),
    supabase.rpc("pulpit_announcements", { _date: today }),
  ]);

  return (
    <>
      <p className="-mt-2 mb-4 text-sm text-muted-foreground first-letter:uppercase">{formatLongDate(today)}</p>
      <PulpitAnnouncements items={(avisos.data ?? []) as PulpitAnnouncement[]} serviceDate={today} />
      <div className="mb-4">
        <ShareWithPulpit />
      </div>
      <VisitorsLive initial={(data ?? []) as Visitor[]} serviceDate={today} mode="pulpito" />
    </>
  );
}

export default function PulpitoPage() {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Visão de Púlpito</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white/70" />}>
        <Pulpit />
      </Suspense>
    </div>
  );
}
