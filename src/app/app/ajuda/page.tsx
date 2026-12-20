import { Suspense } from "react";
import { ChevronDown } from "lucide-react";

import { requireProfile } from "@/lib/auth/session";
import { guidesFor } from "@/lib/guides";

export const metadata = { title: "Passo a passo" };

/** **negrito** → <b> */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("**").map((part, i) => (i % 2 ? <b key={i} className="font-semibold text-foreground">{part}</b> : part))}
    </>
  );
}

async function Guides() {
  const me = await requireProfile();
  const guides = guidesFor(me.roles);
  // Abre o guia da função principal (não o "Para todos" nem o do púlpito, que vêm junto).
  const main = guides.find((g) => g.id !== "todos" && g.id !== "pulpito")?.id ?? guides[0]?.id;
  return (
    <div className="space-y-3">
      {guides.map((g) => (
        <details key={g.id} open={g.id === main} className="group rounded-2xl bg-white/90 shadow-sm">
          <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1">
              <span className="block font-display text-base font-extrabold text-primary uppercase">{g.title}</span>
              <span className="block text-xs text-muted-foreground">{g.intro}</span>
            </span>
            <ChevronDown className="size-5 shrink-0 text-primary transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="space-y-5 px-4 pb-5">
            {g.sections.map((s) => (
              <section key={s.title} className="space-y-2">
                <h2 className="text-sm font-bold text-primary">{s.title}</h2>
                <ol className="space-y-2">
                  {s.steps.map((step, i) => (
                    <li key={i} className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <Rich text={step} />
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}

export default function AjudaPage() {
  return (
    <div>
      <h1 className="font-display text-xl font-extrabold text-primary uppercase">Passo a passo</h1>
      <p className="mb-4 text-sm text-muted-foreground">Toque em cada parte para abrir. Aparece só o que faz parte das suas funções.</p>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Guides />
      </Suspense>
    </div>
  );
}
