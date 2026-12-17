import { Suspense } from "react";

import type { MuralRequestView } from "@/components/avisos/mural-request-card";
import type { RequestView } from "@/components/briefing/request-card";
import { LEAD_DAYS } from "@/lib/briefing";
import { withSignedPreviews } from "@/lib/briefing-data";
import { requireProfile } from "@/lib/auth/session";
import { churchNowTime, churchToday } from "@/lib/dates";
import { addDays } from "@/lib/services";
import { createClient } from "@/lib/supabase/server";

import { LeaderBriefing } from "./leader-briefing";

export const metadata = { title: "Pedidos para a Mídia" };

async function Briefing() {
  const me = await requireProfile(["leader", "office"]);
  const today = churchToday();
  const supabase = await createClient();
  const [reqRes, avisosRes] = await Promise.all([
    supabase.from("media_requests").select("*").eq("requester_id", me.id).gte("event_date", addDays(today, -60)).order("event_date"),
    supabase.from("mural_requests").select("*").eq("requester_id", me.id).order("created_at", { ascending: false }).limit(40),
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
    />
  );
}

export default function BriefingPage() {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Pedidos para a Mídia</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Briefing />
      </Suspense>
    </div>
  );
}
