import { Suspense } from "react";

import { requireProfile } from "@/lib/auth/session";

import { AnnouncementForm } from "../announcement-form";

export const metadata = { title: "Publicar no mural" };

async function NewAnnouncement() {
  await requireProfile(["media"]);
  return <AnnouncementForm />;
}

export default function NovoAvisoPage() {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Publicar no mural</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <NewAnnouncement />
      </Suspense>
    </div>
  );
}
