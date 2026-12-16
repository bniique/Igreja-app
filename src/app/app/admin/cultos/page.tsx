import { Suspense } from "react";

import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { ServiceSchedule } from "@/types/database";

import { SchedulesManager } from "./schedules-manager";

export const metadata = { title: "Cultos Fixos" };

async function Cultos() {
  await requireProfile(["office"]);
  const supabase = await createClient();
  const { data, error } = await supabase.from("service_schedules").select("*").order("weekday").order("start_time");
  if (error) return <p className="text-sm text-destructive">Não foi possível carregar (código: {error.code}).</p>;
  return <SchedulesManager schedules={(data ?? []) as ServiceSchedule[]} />;
}

export default function CultosFixosPage() {
  return (
    <div>
      <h1 className="mb-1 font-display text-xl font-extrabold text-primary uppercase">Cultos fixos</h1>
      <p className="mb-4 text-sm text-muted-foreground">
        A programação que se repete toda semana ou todo mês. Aparece no calendário, no mural e no envio de louvores.
      </p>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Cultos />
      </Suspense>
    </div>
  );
}
