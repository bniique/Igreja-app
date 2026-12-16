import { Suspense } from "react";

import { AnnouncementCard } from "@/components/mural/announcement-card";
import { hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { Announcement } from "@/types/database";

export const metadata = { title: "Galeria Pós-Culto" };

async function Galeria() {
  const me = await requireProfile();
  const canEdit = hasRole(me.roles, "media");
  const supabase = await createClient();

  let query = supabase
    .from("announcements")
    .select("*")
    .lte("event_date", churchToday())
    .order("event_date", { ascending: false })
    .order("event_time", { ascending: false, nullsFirst: false })
    .limit(60);
  // membros só veem eventos que já têm fotos ou vídeo; a mídia vê todos para completar os links
  if (!canEdit) query = query.or("gallery_url.not.is.null,reels_url.not.is.null");

  const { data, error } = await query;
  const items = (data ?? []) as Announcement[];

  if (error) {
    return (
      <p className="rounded-2xl bg-white/80 p-6 text-center text-sm text-destructive">
        Não foi possível carregar a galeria (código: {error.code}).
      </p>
    );
  }

  if (items.length === 0) {
    return (
      <p className="rounded-2xl bg-white/80 p-6 text-center text-sm text-muted-foreground">
        Ainda não há fotos ou vídeos de cultos e festividades.
      </p>
    );
  }

  return (
    <>
      {canEdit && (
        <p className="mb-3 rounded-xl bg-white/80 p-3 text-xs text-muted-foreground">
          Você é da mídia: aparecem aqui todos os eventos que já passaram. Os membros só veem os que têm link de fotos ou vídeo.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((a) => (
          <AnnouncementCard key={a.id} announcement={a} canEdit={canEdit} variant="galeria" />
        ))}
      </div>
    </>
  );
}

export default function GaleriaPage() {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Galeria Pós-Culto</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Galeria />
      </Suspense>
    </div>
  );
}
