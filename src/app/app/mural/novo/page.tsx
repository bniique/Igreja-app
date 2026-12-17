import { Suspense } from "react";

import { requireProfile } from "@/lib/auth/session";
import { getDepartment } from "@/lib/departments";
import { createClient } from "@/lib/supabase/server";

import { AnnouncementForm, type AnnouncementDraft } from "../announcement-form";

export const metadata = { title: "Publicar no mural" };

async function NewAnnouncement({ searchParams }: { searchParams: PageProps<"/app/mural/novo">["searchParams"] }) {
  const [, params] = await Promise.all([requireProfile(["media"]), searchParams]);
  const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);
  const supabase = await createClient();

  // A partir de um pedido de festividade/evento (briefing)
  if (isId(params.briefing)) {
    const { data: b } = await supabase.from("media_requests").select("*").eq("id", params.briefing).maybeSingle();
    if (b) {
      const draft: AnnouncementDraft = {
        kind: b.kind === "evento" ? "aviso" : "festividade",
        title: b.event_name,
        description: [b.location ? `Local: ${b.location}` : null, b.kind === "evento" ? b.notes : null].filter(Boolean).join("\n"),
        eventDate: b.event_date,
        eventTime: b.event_time?.slice(0, 5) ?? "",
        theme: b.theme ?? "",
        singers: b.confirmed_names ?? "",
        department: getDepartment(b.department) ? b.department : "",
        posterUrl: null,
        showOnMural: b.publish_on_mural ?? true,
        showOnPulpit: b.read_on_pulpit ?? false,
      };
      return (
        <>
          <p className="mb-3 rounded-xl bg-primary/10 p-3 text-sm text-primary">
            Dados do pedido “{b.event_name}”. Envie o cartaz final e publique.
          </p>
          <AnnouncementForm draft={draft} />
        </>
      );
    }
  }

  const pedido = isId(params.pedido) ? params.pedido : null;
  if (!pedido) return <AnnouncementForm />;

  const { data: r } = await supabase
    .from("mural_requests")
    .select("*, requester:profiles!mural_requests_requester_id_fkey(full_name)")
    .eq("id", pedido)
    .maybeSingle();
  if (!r || r.status !== "pending") return <AnnouncementForm />;
  const draft: AnnouncementDraft = {
    title: r.title,
    description: r.details,
    eventDate: r.event_date ?? "",
    eventTime: r.event_time?.slice(0, 5) ?? "",
    posterUrl: r.image_url,
    department: getDepartment(r.department) ? (r.department as string) : "",
    showOnMural: r.show_on_mural ?? true,
    showOnPulpit: r.read_on_pulpit ?? false,
  };
  const requester = (r.requester as unknown as { full_name: string } | null)?.full_name;
  return (
    <>
      <p className="mb-3 rounded-xl bg-primary/10 p-3 text-sm text-primary">
        Pedido de aviso{requester ? ` (${requester})` : ""}. Revise o texto, troque a imagem se quiser e publique.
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
