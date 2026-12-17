import { Suspense } from "react";
import Link from "next/link";
import { CalendarClock, CalendarCog, Clock, MessageSquarePlus, MonitorPlay } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { RequestView } from "@/components/briefing/request-card";
import { withSignedPreviews } from "@/lib/briefing-data";
import { hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";
import { addDays } from "@/lib/services";
import { createClient } from "@/lib/supabase/server";

import { Kanban } from "./kanban";

export const metadata = { title: "Painel da Mídia" };

async function Painel() {
  const me = await requireProfile(["media", "pastor"]);
  const supabase = await createClient();
  // entregues somem do quadro 30 dias depois do evento
  const { data, error } = await supabase
    .from("media_requests")
    .select("*, requester:profiles!media_requests_requester_id_fkey(full_name)")
    .or(`status.neq.delivered,event_date.gte.${addDays(churchToday(), -30)}`)
    .order("event_date")
    .limit(300);
  if (error) return <p className="text-sm text-destructive">Não foi possível carregar (código: {error.code}).</p>;
  const requests = await withSignedPreviews(supabase, (data ?? []) as RequestView[]);
  const isMedia = hasRole(me.roles, "media");
  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-2">
        <Button asChild variant="outline">
          <Link href="/app/midia/agendamentos">
            <CalendarClock /> Agendamentos
          </Link>
        </Button>
        {isMedia && (
          <Button asChild variant="outline">
            <Link href="/app/midia/horarios">
              <Clock /> Horários livres
            </Link>
          </Button>
        )}
        <Button asChild variant="outline">
          <Link href="/app/midia/avisos">
            <MessageSquarePlus /> Avisos p/ postar
          </Link>
        </Button>
        {isMedia && (
          <Button asChild variant="outline">
            <Link href="/app/midia/cultos">
              <CalendarCog /> Cultos fixos
            </Link>
          </Button>
        )}
        {isMedia && (
          <Button asChild variant="outline">
            <Link href="/app/midia/fundos">
              <MonitorPlay /> Fundos do telão
            </Link>
          </Button>
        )}
      </div>
      <Kanban requests={requests} readOnly={!isMedia} />
    </>
  );
}

export default function MidiaPage() {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Painel da Mídia</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Painel />
      </Suspense>
    </div>
  );
}
