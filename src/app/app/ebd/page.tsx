import Link from "next/link";
import { BookOpen, GraduationCap } from "lucide-react";

import { Button } from "@/components/ui/button";

export const metadata = { title: "EBD — Escola Bíblica Dominical" };

/** Aba da EBD: por enquanto só "Em breve" (conteúdo a definir com a igreja). */
export default function EbdPage() {
  return (
    <div className="flex flex-col items-center gap-5 pt-6 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary">
        <GraduationCap className="size-10" aria-hidden />
      </span>
      <div className="space-y-2">
        <h1 className="font-display text-xl font-extrabold text-primary uppercase">Escola Bíblica Dominical</h1>
        <p className="inline-block rounded-full bg-[#E0A52E]/20 px-3 py-1 text-xs font-semibold tracking-wide text-[#8a5f0f] uppercase">
          Em breve
        </p>
      </div>
      <p className="max-w-xs text-sm text-muted-foreground">
        Estamos preparando um espaço para a EBD aqui no app. Enquanto isso, nos vemos todo domingo na Escola Bíblica!
      </p>
      <Button asChild variant="outline">
        <Link href="/app/biblia">
          <BookOpen /> Abrir a Bíblia
        </Link>
      </Button>
    </div>
  );
}
