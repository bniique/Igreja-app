import { Suspense } from "react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

export const metadata = { title: "Perfil indisponível" };

const HINTS: Record<string, string> = {
  "42501":
    "O banco recusou a leitura (permissão). A administração precisa rodar no Supabase o SQL de permissões (20261216000005_grants.sql).",
  "perfil-inexistente":
    "Sua conta existe, mas o perfil não foi criado. A administração precisa conferir se o SQL da Fase 1 foi aplicado antes do cadastro.",
};

async function Detalhes({ searchParams }: { searchParams: PageProps<"/app/perfil-indisponivel">["searchParams"] }) {
  const { codigo } = await searchParams;
  const code = typeof codigo === "string" ? codigo : "desconhecido";
  return (
    <>
      <p className="text-sm text-muted-foreground">
        {HINTS[code] ?? "Tente novamente em instantes. Se continuar, avise a administração."}
      </p>
      <p className="font-mono text-xs text-muted-foreground">Código: {code}</p>
    </>
  );
}

export default function PerfilIndisponivel(props: PageProps<"/app/perfil-indisponivel">) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl bg-white/85 px-6 py-12 text-center">
      <TriangleAlert className="size-10 text-warning" aria-hidden />
      <h1 className="font-display text-lg font-extrabold text-primary uppercase">
        Não foi possível carregar seu perfil
      </h1>
      <Suspense>
        <Detalhes searchParams={props.searchParams} />
      </Suspense>
      <div className="flex gap-2">
        <Button asChild>
          <Link href="/app" prefetch={false}>Tentar de novo</Link>
        </Button>
        <form action="/auth/signout" method="post">
          <Button type="submit" variant="outline">
            Sair
          </Button>
        </form>
      </div>
    </div>
  );
}
