import { Suspense } from "react";

import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

import { AnnouncementForm, type AnnouncementDraft } from "../announcement-form";

export const metadata = { title: "Publicar no mural" };

async function NewAnnouncement({ searchParams }: { searchParams: PageProps<"/app/mural/novo">["searchParams"] }) {
  const [, params] = await Promise.all([requireProfile(["media"]), searchParams]);
  const pedido = typeof params.pedido === "string" && /^[0-9a-f-]{36}$/i.test(params.pedido) ? params.pedido : null;
  if (!pedido) return <AnnouncementForm />;

  const supabase = await createClient();
  const { data: r } = await supabase
    .from("mural_requests")
    .select("id, title, details, event_date, event_time, image_url, status, requester:profiles!mural_requests_requester_id_fkey(full_name)")
    .eq("id", pedido)
    .maybeSingle();
  if (!r || r.status !== "pending") return <AnnouncementForm />;
  const draft: AnnouncementDraft = {
    title: r.title,
    description: r.details,
    eventDate: r.event_date ?? "",
    eventTime: r.event_time?.slice(0, 5) ?? "",
    posterUrl: r.image_url,
  };
  const requester = (r.requester as unknown as { full_name: string } | null)?.full_name;
  return (
    <>
      <p className="mb-3 rounded-xl bg-primary/10 p-3 text-sm text-primary">
        Pedido do administrativo{requester ? ` (${requester})` : ""}. Revise o texto, troque a imagem se quiser e publique.
      </p>
      <AnnouncementForm draft={draft} requestId={r.id} />
    </>
  );
}

export default function NovoAvisoPage({ searchParams }: PageProps<"/app/mural/novo">) {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Publicar no mural</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <NewAnnouncement searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
