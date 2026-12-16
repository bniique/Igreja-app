import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";

import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Announcement } from "@/types/database";

import { AnnouncementForm } from "../../announcement-form";

export const metadata = { title: "Editar aviso" };

async function EditAnnouncement({ params }: { params: PageProps<"/app/mural/[id]/editar">["params"] }) {
  await requireProfile(["media"]);
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const { data } = await supabase.from("announcements").select("*").eq("id", id).maybeSingle<Announcement>();
  if (!data) notFound();
  return <AnnouncementForm initial={data} />;
}

export default function EditarAvisoPage({ params }: PageProps<"/app/mural/[id]/editar">) {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Editar</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <EditAnnouncement params={params} />
      </Suspense>
    </div>
  );
}
