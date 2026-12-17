import { Suspense } from "react";
import type { Metadata } from "next";

import { Brasao } from "@/components/app/brand";

import { PulpitLinkView } from "./pulpit-link-view";

export const metadata: Metadata = {
  title: "Visitantes do culto",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

async function Content({ params }: { params: PageProps<"/visitantes/[token]">["params"] }) {
  const { token } = await params;
  if (!/^[0-9a-f]{64}$/.test(token)) {
    return (
      <p className="rounded-2xl bg-white/90 px-6 py-12 text-center text-sm text-muted-foreground">
        Link inválido. Peça um novo QR Code à recepção.
      </p>
    );
  }
  return <PulpitLinkView token={token} />;
}

export default function VisitantesPage(props: PageProps<"/visitantes/[token]">) {
  return (
    <div className="bg-marble flex min-h-dvh flex-col">
      <header className="bg-primary pt-[env(safe-area-inset-top)] text-primary-foreground shadow-md">
        <div className="mx-auto flex h-16 w-full max-w-2xl items-center gap-2.5 px-4">
          <span className="flex size-11 items-center justify-center rounded-full bg-white p-1 shadow-sm">
            <Brasao size={34} />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-sm font-extrabold tracking-wide">AD BELÉM · SETOR 06</span>
            <span className="block text-xs text-primary-foreground/85">Jardim Monte Alegre</span>
          </span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Visitantes do culto</h1>
        <Suspense>
          <Content params={props.params} />
        </Suspense>
      </main>
    </div>
  );
}
