import { Suspense } from "react";

import { ShareWithPulpit } from "@/components/visitors/share-with-pulpit";
import { requireProfile } from "@/lib/auth/session";
import { churchToday, formatLongDate } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { Visitor } from "@/types/database";

import { ReceptionScreen } from "./reception-screen";

export const metadata = { title: "Recepção" };

async function Reception() {
  await requireProfile(["reception"]);
  const today = churchToday();
  const supabase = await createClient();

  const [visitorsRes, congregationsRes] = await Promise.all([
    supabase.from("visitors").select("*").eq("service_date", today).order("created_at"),
    supabase.from("congregations").select("name").order("name").limit(500),
  ]);

  return (
    <>
      <p className="-mt-2 mb-4 text-sm text-muted-foreground first-letter:uppercase">{formatLongDate(today)}</p>
      <div className="mb-4">
        <ShareWithPulpit />
      </div>
      <ReceptionScreen
        serviceDate={today}
        initialVisitors={(visitorsRes.data ?? []) as Visitor[]}
        congregations={(congregationsRes.data ?? []).map((c) => c.name as string)}
      />
    </>
  );
}

export default function RecepcaoPage() {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Recepção</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Reception />
      </Suspense>
    </div>
  );
}
