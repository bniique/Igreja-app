import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";

export const metadata = { title: "Controle da Projeção" };

const COLUMNS = [
  { title: "Roteiro do Culto", text: "Louvores dos departamentos, Harpa, visitantes e avisos do dia." },
  { title: "Busca Rápida & Slides", text: "Bíblia ARC/RVR1960, Harpa Cristã e acervo de letras." },
  { title: "Ao Vivo", text: "Prévia do telão, idioma (PT-BR / ES / Bilíngue), fundos e emergência." },
];

export default function ControlePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-neutral-950 text-neutral-100">
      <header className="flex items-center justify-between border-b border-white/10 px-4 py-2">
        <h1 className="font-semibold">Controle da Projeção</h1>
        <Button asChild size="sm" variant="secondary">
          <Link href="/projecao/tela" target="_blank">
            Abrir tela do telão <ExternalLink />
          </Link>
        </Button>
      </header>
      <div className="grid flex-1 grid-cols-[1fr_1.4fr_1fr] gap-px bg-white/10">
        {COLUMNS.map((c) => (
          <section key={c.title} className="bg-neutral-950 p-4">
            <h2 className="mb-2 text-sm font-semibold tracking-wide text-neutral-400 uppercase">
              {c.title}
            </h2>
            <p className="text-sm text-neutral-500">{c.text}</p>
            <p className="mt-4 text-xs text-neutral-600">Disponível na Fase 4.</p>
          </section>
        ))}
      </div>
    </div>
  );
}
