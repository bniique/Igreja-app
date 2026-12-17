import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { CalendarEvent } from "@/types/database";

import { EventForm } from "../../event-form";

export const metadata = { title: "Alterar evento" };

async function EditEvent({ params }: { params: PageProps<"/app/agenda/[id]/editar">["params"] }) {
  const me = await requireProfile(["leader", "media"]);
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("calendar_events").select("*").eq("id", id).maybeSingle<CalendarEvent>();
  if (!data) notFound();
  if (!hasRole(me.roles, "media") && data.requester_id !== me.id) redirect("/app/cultos");
  return <EventForm initial={data} myDepartments={me.departments ?? []} today={churchToday()} />;
}

export default function EditarEventoPage({ params }: PageProps<"/app/agenda/[id]/editar">) {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Alterar evento</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <EditEvent params={params} />
      </Suspense>
    </div>
  );
}
