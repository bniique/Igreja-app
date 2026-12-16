import { Suspense } from "react";

import { requireProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";

import { EventForm } from "../event-form";

export const metadata = { title: "Marcar evento" };

async function NewEvent() {
  const me = await requireProfile(["leader"]);
  return <EventForm myDepartments={me.departments ?? []} today={churchToday()} />;
}

export default function NovaDataPage() {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Marcar evento</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <NewEvent />
      </Suspense>
    </div>
  );
}
