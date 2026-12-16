import { Suspense } from "react";

import { AdminRequestCard, type AdminRequestView, type NoteView } from "@/components/solicitacoes/admin-request-card";
import { canSeeEverything, hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";
import { addDays } from "@/lib/services";
import { createClient } from "@/lib/supabase/server";
import type { AdminRequest } from "@/types/database";

import { RequestForm } from "./request-form";
import { StatusTabs } from "./status-tabs";

export const metadata = { title: "Solicitações Administrativas" };

async function Solicitacoes() {
  const me = await requireProfile(["leader", "pastor", "office"]);
  const isAdmin = hasRole(me.roles, "office");
  const seesAll = canSeeEverything(me.roles) || isAdmin;
  const supabase = await createClient();

  let query = supabase
    .from("admin_requests")
    .select("*, requester:profiles!admin_requests_requester_id_fkey(full_name)")
    .order("created_at", { ascending: false })
    .limit(200);
  // concluídas/recusadas antigas saem da lista depois de 90 dias
  query = query.or(`status.in.(pending,approved),updated_at.gte.${addDays(churchToday(), -90)}`);
  if (!seesAll) query = query.eq("requester_id", me.id);
  const { data, error } = await query;
  if (error) return <p className="text-sm text-destructive">Não foi possível carregar (código: {error.code}).</p>;

  const rows = (data ?? []) as (AdminRequest & { requester?: { full_name: string } | null })[];
  const ids = rows.map((r) => r.id);
  const { data: notes } = ids.length
    ? await supabase
        .from("admin_request_notes")
        .select("*, author:profiles!admin_request_notes_author_id_fkey(full_name)")
        .in("request_id", ids)
        .order("created_at")
    : { data: [] };
  const byRequest = new Map<string, NoteView[]>();
  for (const n of (notes ?? []) as NoteView[]) byRequest.set(n.request_id, [...(byRequest.get(n.request_id) ?? []), n]);
  const requests: AdminRequestView[] = rows.map((r) => ({ ...r, notes: byRequest.get(r.id) ?? [] }));

  if (seesAll) {
    return (
      <>
        {!isAdmin && (
          <p className="mb-4 rounded-xl bg-white/80 p-3 text-xs text-muted-foreground">
            Acesso de pastor: você acompanha todas as solicitações. Só a administração muda a situação.
          </p>
        )}
        {hasRole(me.roles, "leader") && !isAdmin && (
          <div className="mb-4">
            <RequestForm myDepartments={me.departments ?? []} today={churchToday()} startOpen={false} />
          </div>
        )}
        <StatusTabs requests={requests} mode={isAdmin ? "admin" : "viewer"} meId={me.id} />
      </>
    );
  }

  return (
    <div className="space-y-5">
      <RequestForm myDepartments={me.departments ?? []} today={churchToday()} startOpen={requests.length === 0} />
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-primary">Minhas solicitações</h2>
        {requests.length === 0 ? (
          <p className="rounded-2xl bg-white/80 p-5 text-center text-sm text-muted-foreground">Nenhuma solicitação ainda.</p>
        ) : (
          requests.map((r) => <AdminRequestCard key={r.id} request={r} mode="leader" meId={me.id} />)
        )}
      </section>
    </div>
  );
}

export default function SolicitacoesPage() {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Solicitações</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Solicitacoes />
      </Suspense>
    </div>
  );
}
