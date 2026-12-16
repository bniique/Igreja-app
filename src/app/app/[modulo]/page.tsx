import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Construction } from "lucide-react";

import { Button } from "@/components/ui/button";
import { APP_MODULES, canAccessPath } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";

/** Placeholder dos módulos da Fase 3 (já com controle de acesso por role). */
async function ModulePlaceholder({ params }: { params: PageProps<"/app/[modulo]">["params"] }) {
  const { modulo } = await params;
  const href = `/app/${modulo}`;
  const mod = APP_MODULES.find((m) => m.href === href);
  if (!mod) notFound();

  const profile = await requireProfile();
  if (!canAccessPath(profile.roles, href)) redirect("/app?acesso=negado");

  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <Construction className="size-10 text-muted-foreground" aria-hidden />
      <h1 className="font-display text-lg font-extrabold text-primary uppercase">{mod.label}</h1>
      <p className="max-w-xs text-sm text-muted-foreground">
        Este módulo está em construção e chega na próxima fase.
      </p>
      <Button asChild variant="outline">
        <Link href="/app">Voltar ao início</Link>
      </Button>
    </div>
  );
}

export default function Page(props: PageProps<"/app/[modulo]">) {
  return (
    <Suspense>
      <ModulePlaceholder params={props.params} />
    </Suspense>
  );
}
