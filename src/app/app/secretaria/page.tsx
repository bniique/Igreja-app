import { Suspense } from "react";
import Link from "next/link";

import { MessageCard, type SecretaryMessageView } from "@/components/secretaria/message-card";
import { canSeeEverything, hasAnyRole, hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { SECRETARY_STATUS_LABELS, SECRETARY_STATUS_ORDER } from "@/lib/secretary";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import type { SecretaryMessageStatus } from "@/types/database";

import { SolicitacoesContent } from "../solicitacoes/page";
import { MessageForm } from "./message-form";

export const metadata = { title: "Fale com a Secretaria" };

const SELECT = "*, replier:profiles!secretary_messages_replied_by_fkey(full_name)";

async function Secretaria({ searchParams }: { searchParams: PageProps<"/app/secretaria">["searchParams"] }) {
  const [me, params] = await Promise.all([requireProfile(), searchParams]);
  const isOffice = hasRole(me.roles, "office");
  const seesAll = isOffice || canSeeEverything(me.roles);
  // Solicitações administrativas: só líderes, pastor e administrativo/admin
  const canRequests = hasAnyRole(me.roles, ["leader", "pastor", "office"]);
  const tab = canRequests && params.aba === "solicitacoes" ? "solicitacoes" : "mensagens";

  return (
    <>
      {canRequests && (
        <nav className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-white/80 p-1" aria-label="Seções">
          {[
            { id: "mensagens", label: "Mensagens" },
            { id: "solicitacoes", label: "Solicitações" },
          ].map((t) => (
            <Link
              key={t.id}
              href={`/app/secretaria?aba=${t.id}`}
              scroll={false}
              className={cn(
                "rounded-xl py-2.5 text-center text-sm font-semibold",
                tab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground",
              )}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      )}
      {tab === "solicitacoes" ? (
        <SolicitacoesContent />
      ) : (
        <Mensagens me={me} seesAll={seesAll} isOffice={isOffice} status={params.status} />
      )}
    </>
  );
}

async function Mensagens({
  me,
  seesAll,
  isOffice,
  status,
}: {
  me: Awaited<ReturnType<typeof requireProfile>>;
  seesAll: boolean;
  isOffice: boolean;
  status: string | string[] | undefined;
}) {
  const supabase = await createClient();
  const prof = await supabase.from("profiles").select("phone").eq("id", me.id).maybeSingle();
  const myPhone = (prof.data as { phone?: string | null } | null)?.phone ?? "";

  if (seesAll) {
    const { data, error } = await supabase.from("secretary_messages").select(SELECT).order("created_at", { ascending: false }).limit(300);
    if (error) return <p className="text-sm text-destructive">Não foi possível carregar (código: {error.code}).</p>;
    const all = (data ?? []) as SecretaryMessageView[];
    const tab = (SECRETARY_STATUS_ORDER as string[]).includes(String(status)) ? (status as SecretaryMessageStatus) : "open";
    const counts = Object.fromEntries(SECRETARY_STATUS_ORDER.map((s) => [s, all.filter((m) => m.status === s).length]));
    const list = all.filter((m) => m.status === tab);
    if (tab === "open") list.reverse(); // mais antiga primeiro
    return (
      <div className="space-y-4">
        {!isOffice && (
          <p className="rounded-xl bg-white/80 p-3 text-xs text-muted-foreground">
            Acesso de pastor: você vê as mensagens. Quem responde é o administrativo da igreja.
          </p>
        )}
        <MessageForm defaultName={me.full_name} defaultPhone={myPhone} startOpen={false} />
        <h2 className="pt-2 text-sm font-bold text-primary">Mensagens recebidas</h2>
        <nav className="grid grid-cols-3 gap-1 rounded-2xl bg-white/80 p-1" aria-label="Situação">
          {SECRETARY_STATUS_ORDER.map((s) => (
            <Link
              key={s}
              href={`/app/secretaria?aba=mensagens&status=${s}`}
              scroll={false}
              className={cn(
                "rounded-xl px-1 py-2 text-center text-[11px] leading-tight font-semibold",
                tab === s ? "bg-primary text-primary-foreground" : "text-muted-foreground",
              )}
            >
              <span className="block text-lg font-bold">{counts[s]}</span>
              {SECRETARY_STATUS_LABELS[s]}
            </Link>
          ))}
        </nav>
        {list.length === 0 ? (
          <p className="rounded-2xl bg-white/80 p-5 text-center text-sm text-muted-foreground">Nenhuma mensagem aqui.</p>
        ) : (
          <div className="space-y-2">
            {list.map((m) => <MessageCard key={m.id} message={m} mode={isOffice ? "office" : "viewer"} />)}
          </div>
        )}
      </div>
    );
  }

  const mine = await supabase.from("secretary_messages").select(SELECT).eq("requester_id", me.id).order("created_at", { ascending: false }).limit(50);
  if (mine.error) return <p className="text-sm text-destructive">Não foi possível carregar (código: {mine.error.code}).</p>;
  const messages = (mine.data ?? []) as SecretaryMessageView[];
  const phone = myPhone || messages[0]?.phone || "";

  return (
    <div className="space-y-5">
      <p className="rounded-xl bg-white/80 p-3 text-xs text-muted-foreground">
        Dúvidas, cartas, cadastro, batismo, apresentação de criança… Mande sua mensagem para a secretaria da igreja. Nome e
        telefone são obrigatórios para podermos te responder.
      </p>
      <MessageForm defaultName={me.full_name} defaultPhone={phone} startOpen={messages.length === 0} />
      {messages.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-primary">Minhas mensagens</h2>
          {messages.map((m) => <MessageCard key={m.id} message={m} mode="mine" />)}
        </section>
      )}
    </div>
  );
}

export default function SecretariaPage({ searchParams }: PageProps<"/app/secretaria">) {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Fale com a Secretaria</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Secretaria searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
