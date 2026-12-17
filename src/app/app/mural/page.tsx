import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { churchToday, daysAgoIso } from "@/lib/dates";
import { addDays } from "@/lib/services";
import { loadOccurrences } from "@/lib/services-data";
import { createClient } from "@/lib/supabase/server";
import type { Announcement } from "@/types/database";

import { MuralFeed } from "./mural-feed";

export const metadata = { title: "Mural e Festividades" };

/** Avisos sem data ficam no mural por 14 dias depois de publicados. */
const UNDATED_DAYS = 14;

async function Mural() {
  const me = await requireProfile();
  const canEdit = hasRole(me.roles, "media");
  const today = churchToday();
  const since = daysAgoIso(UNDATED_DAYS);

  const supabase = await createClient();
  const servicesPromise = loadOccurrences(today, addDays(today, 6));
  const { data, error } = await supabase
    .from("announcements")
    .select("*")
    .or(`event_date.gte.${today},and(event_date.is.null,created_at.gte.${since})`)
    .order("event_date", { ascending: true, nullsFirst: true })
    .order("event_time", { ascending: true, nullsFirst: true })
    .order("created_at", { ascending: false })
    .limit(100);
  const services = await servicesPromise;

  return (
    <>
      {canEdit && (
        <Button asChild className="mb-4 w-full" size="lg">
          <Link href="/app/mural/novo">
            <Plus /> Publicar aviso ou festividade
          </Link>
        </Button>
      )}
      {error ? (
        <p className="rounded-2xl bg-white/80 p-6 text-center text-sm text-destructive">
          Não foi possível carregar o mural (código: {error.code}).
        </p>
      ) : (
        <MuralFeed items={((data ?? []) as Announcement[]).filter((a) => canEdit || a.show_on_mural !== false)} services={services.ok ? services.occurrences : []} canEdit={canEdit} />
      )}
    </>
  );
}

export default function MuralPage() {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Mural e Festividades</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Mural />
      </Suspense>
    </div>
  );
}
