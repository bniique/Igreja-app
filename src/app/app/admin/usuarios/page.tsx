import { Suspense } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";

import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

import type { AdminUser } from "./schema";
import { UsersManager } from "./users-manager";

export const metadata = { title: "Membros e Acessos" };

async function UsersList() {
  const me = await requireProfile(["admin"]);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_users");

  if (error) {
    console.error("admin_list_users", error);
    return (
      <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
        Não foi possível carregar a lista. Confira se a migration
        <code className="mx-1">20261216000004_admin_users.sql</code>
        foi aplicada no Supabase.
      </p>
    );
  }

  return <UsersManager users={(data ?? []) as AdminUser[]} currentUserId={me.id} />;
}

export default function UsuariosPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-xl font-extrabold text-primary uppercase">Membros e Acessos</h1>
        <p className="text-sm text-muted-foreground">
          Todos entram como membro. Toque em uma pessoa para liberar acessos especiais.
        </p>
        <Link href="/app/admin/notificacoes" className="mt-2 inline-flex items-center gap-1.5 text-sm text-primary underline">
          <Bell className="size-4" aria-hidden /> Configurar notificações no celular
        </Link>
      </div>
      <Suspense
        fallback={
          <div className="flex flex-col gap-2" aria-busy>
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl bg-white/70" />
            ))}
          </div>
        }
      >
        <UsersList />
      </Suspense>
    </div>
  );
}
