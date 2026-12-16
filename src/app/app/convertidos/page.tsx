import { Suspense } from "react";
import Link from "next/link";

import { ConvertCard, type ConvertView } from "@/components/convertidos/convert-card";
import { canSeeEverything, hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { CONVERT_STATUS_LABELS, CONVERT_STATUS_ORDER } from "@/lib/converts";
import { churchToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import type { ConvertStatus } from "@/types/database";

import { ConvertForm } from "./convert-form";

export const metadata = { title: "Novos Convertidos" };

async function Convertidos({ searchParams }: { searchParams: PageProps<"/app/convertidos">["searchParams"] }) {
  const [me, params] = await Promise.all([requireProfile(["office", "pastor", "reception"]), searchParams]);
  const isOffice = hasRole(me.roles, "office");
  const seesList = isOffice || canSeeEverything(me.roles);
  const today = churchToday();

  // Recepção: só cadastra (não vê a lista — dados pessoais).
  if (!seesList) {
    return (
      <div className="space-y-4">
        <p className="rounded-xl bg-white/80 p-3 text-xs text-muted-foreground">
          Cadastre quem aceitou Jesus ou se reconciliou no culto. O administrativo da igreja entra em contato depois.
        </p>
        <ConvertForm today={today} startOpen collapsible={false} />
      </div>
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("new_converts")
    .select("*, registrar:profiles!new_converts_registered_by_fkey(full_name)")
    .order("service_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) return <p className="text-sm text-destructive">Não foi possível carregar (código: {error.code}).</p>;
  const all = (data ?? []) as ConvertView[];
  const tab = (CONVERT_STATUS_ORDER as string[]).includes(String(params.status)) ? (params.status as ConvertStatus) : "new";
  const counts = Object.fromEntries(CONVERT_STATUS_ORDER.map((s) => [s, all.filter((c) => c.status === s).length]));
  const list = all.filter((c) => c.status === tab);

  return (
    <div className="space-y-4">
      {!isOffice && (
        <p className="rounded-xl bg-white/80 p-3 text-xs text-muted-foreground">
          Acesso de pastor: você vê todos e pode cadastrar. O acompanhamento é feito pelo administrativo.
        </p>
      )}
      <ConvertForm today={today} startOpen={false} collapsible />
      <nav className="grid grid-cols-4 gap-1 rounded-2xl bg-white/80 p-1" aria-label="Situação">
        {CONVERT_STATUS_ORDER.map((s) => (
          <Link
            key={s}
            href={`/app/convertidos?status=${s}`}
            scroll={false}
            className={cn(
              "rounded-xl px-1 py-2 text-center text-[11px] leading-tight font-semibold",
              tab === s ? "bg-primary text-primary-foreground" : "text-muted-foreground",
            )}
          >
            <span className="block text-lg font-bold">{counts[s]}</span>
            {CONVERT_STATUS_LABELS[s]}
          </Link>
        ))}
      </nav>
      {list.length === 0 ? (
        <p className="rounded-2xl bg-white/80 p-5 text-center text-sm text-muted-foreground">Ninguém nesta lista.</p>
      ) : (
        <div className="space-y-2">
          {list.map((c) => <ConvertCard key={c.id} convert={c} canEdit={isOffice} />)}
        </div>
      )}
    </div>
  );
}

export default function ConvertidosPage({ searchParams }: PageProps<"/app/convertidos">) {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Novos convertidos</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Convertidos searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
