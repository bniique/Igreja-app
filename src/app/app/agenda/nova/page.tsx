import { Suspense } from "react";

import { hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";

import { EventForm } from "../event-form";

export const metadata = { title: "Pedir uma data" };

async function NewEvent() {
  const me = await requireProfile(["leader"]);
  return <EventForm myDepartments={me.departments ?? []} today={churchToday()} isAdmin={hasRole(me.roles, "admin")} />;
}

export default function NovaDataPage() {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Pedir uma data</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <NewEvent />
      </Suspense>
    </div>
  );
}
