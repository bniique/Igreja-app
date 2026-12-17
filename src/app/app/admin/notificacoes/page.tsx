import { Suspense } from "react";

import { requireProfile } from "@/lib/auth/session";
import { pushServerStatus } from "@/lib/push/server";
import { createClient } from "@/lib/supabase/server";

import { PushSetup } from "./push-setup";

export const metadata = { title: "Configurar notificações" };

async function Setup() {
  await requireProfile(["admin"]);
  const supabase = await createClient();
  const [{ data: pub, error }, server] = await Promise.all([supabase.rpc("push_public_key"), pushServerStatus(supabase)]);
  if (error) {
    return (
      <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
        Rode primeiro o SQL das notificações (fase3q_notificacoes.sql) no Supabase.
      </p>
    );
  }
  return <PushSetup hasKey={!!pub} server={server} />;
}

export default function NotificacoesPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-xl font-extrabold text-primary uppercase">Notificações</h1>
        <p className="text-sm text-muted-foreground">Configuração feita uma vez só pelo admin do app.</p>
      </div>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-white/70" />}>
        <Setup />
      </Suspense>
    </div>
  );
}
