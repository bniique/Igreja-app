import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { MuralRequestCard, type MuralRequestView } from "@/components/avisos/mural-request-card";
import { hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Avisos para postar" };

async function Pedidos() {
  const me = await requireProfile(["media", "pastor"]);
  const isMedia = hasRole(me.roles, "media");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("mural_requests")
    .select("*, requester:profiles!mural_requests_requester_id_fkey(full_name)")
    .order("created_at", { ascending: false })
    .limit(80);
  if (error) return <p className="text-sm text-destructive">Não foi possível carregar (código: {error.code}).</p>;
  const all = (data ?? []) as MuralRequestView[];
  const pending = all.filter((r) => r.status === "pending").reverse(); // mais antigo primeiro
  const done = all.filter((r) => r.status !== "pending").slice(0, 20);
  const mode = isMedia ? "media" : "viewer";
  return (
    <div className="space-y-5">
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-primary">Para postar ({pending.length})</h2>
        {pending.length === 0 ? (
          <p className="rounded-2xl bg-white/80 p-5 text-center text-sm text-muted-foreground">Nenhum aviso esperando. 🙌</p>
        ) : (
          pending.map((r) => <MuralRequestCard key={r.id} request={r} mode={mode} />)
        )}
      </section>
      {done.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-muted-foreground">Já atendidos</h2>
          {done.map((r) => <MuralRequestCard key={r.id} request={r} mode="viewer" />)}
        </section>
      )}
    </div>
  );
}

export default function MidiaAvisosPage() {
  return (
    <div>
      <Link href="/app/midia" className="mb-2 inline-flex items-center gap-1 text-sm text-primary">
        <ArrowLeft className="size-4" /> Painel da Mídia
      </Link>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Avisos para postar</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Pedidos />
      </Suspense>
    </div>
  );
}
