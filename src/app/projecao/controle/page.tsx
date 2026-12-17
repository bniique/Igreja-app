import { Suspense } from "react";

import { requireProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";

import { ControleClient } from "./controle-client";

export const metadata = { title: "Controle da Projeção" };

async function Controle() {
  await requireProfile(["projection"]);
  return <ControleClient initialDate={churchToday()} />;
}

/** Painel do operador: roteiro do culto, slides e o que está no telão. */
export default function ControlePage() {
  return (
    <Suspense fallback={<div className="h-dvh bg-neutral-950" />}>
      <Controle />
    </Suspense>
  );
}
