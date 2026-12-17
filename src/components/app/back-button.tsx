"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";

const KEY = "app-nav-steps";

/** Voltar: aparece em todas as telas, menos na inicial. Se a pessoa abriu o link direto, vai para a tela "de cima". */
export function BackButton() {
  const pathname = usePathname();
  const router = useRouter();

  // conta quantas telas a pessoa já abriu dentro do app nesta aba
  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, String(Number(sessionStorage.getItem(KEY) ?? "0") + 1));
    } catch {
      /* ignora */
    }
  }, [pathname]);

  if (pathname === "/app" || pathname === "/app/") return null;

  function goBack() {
    let steps = 0;
    try {
      steps = Number(sessionStorage.getItem(KEY) ?? "0");
    } catch {
      /* ignora */
    }
    if (steps > 1 && window.history.length > 1) {
      try {
        sessionStorage.setItem(KEY, String(steps - 2)); // a tela de destino conta de novo
      } catch {
        /* ignora */
      }
      router.back();
      return;
    }
    const parts = pathname.split("/").filter(Boolean); // ["app", "mural", "novo"]
    router.push(parts.length > 2 ? `/${parts[0]}/${parts[1]}` : "/app");
  }

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Voltar"
      className="-ml-2 flex size-10 shrink-0 items-center justify-center rounded-full text-primary-foreground active:bg-white/15"
    >
      <ChevronLeft className="size-7" />
    </button>
  );
}
