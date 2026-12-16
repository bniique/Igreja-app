import { Suspense } from "react";

import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { MediaAvailability } from "@/types/database";

import { WindowsManager } from "./windows-manager";

export const metadata = { title: "Horários livres da mídia" };

async function Horarios() {
  await requireProfile(["media"]);
  const supabase = await createClient();
  const { data } = await supabase.from("media_availability").select("*");
  return <WindowsManager windows={(data ?? []) as MediaAvailability[]} />;
}

export default function HorariosPage() {
  return (
    <div>
      <h1 className="mb-1 font-display text-xl font-extrabold text-primary uppercase">Horários livres</h1>
      <p className="mb-4 text-sm text-muted-foreground">Os líderes só conseguem agendar dentro desses horários.</p>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Horarios />
      </Suspense>
    </div>
  );
}
