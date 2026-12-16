import { Suspense } from "react";

import { MuralRequestCard, type MuralRequestView } from "@/components/avisos/mural-request-card";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

import { AvisoForm } from "./aviso-form";

export const metadata = { title: "Pedir aviso no mural" };

async function Avisos() {
  await requireProfile(["office"]);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("mural_requests")
    .select("*, requester:profiles!mural_requests_requester_id_fkey(full_name)")
    .order("created_at", { ascending: false })
    .limit(60);
  if (error) return <p className="text-sm text-destructive">Não foi possível carregar (código: {error.code}).</p>;
  const requests = (data ?? []) as MuralRequestView[];
  return (
    <div className="space-y-5">
      <p className="rounded-xl bg-white/80 p-3 text-xs text-muted-foreground">
        Escreva o aviso e mande para a mídia. Ela revisa, faz a arte se precisar e publica no mural da igreja.
      </p>
      <AvisoForm startOpen={requests.length === 0} />
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-primary">Avisos pedidos</h2>
        {requests.length === 0 ? (
          <p className="rounded-2xl bg-white/80 p-5 text-center text-sm text-muted-foreground">Nenhum pedido ainda.</p>
        ) : (
          requests.map((r) => <MuralRequestCard key={r.id} request={r} mode="office" />)
        )}
      </section>
    </div>
  );
}

export default function AvisosPage() {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Avisos para o mural</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Avisos />
      </Suspense>
    </div>
  );
}
