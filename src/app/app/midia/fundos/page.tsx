import { Suspense } from "react";

import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { ProjectionBackground } from "@/types/database";

import { FundosManager } from "./fundos-manager";

export const metadata = { title: "Fundos da projeção" };

async function Fundos() {
  await requireProfile(["media"]);
  const supabase = await createClient();
  const { data, error } = await supabase.from("projection_backgrounds").select("*").order("category").order("created_at");
  if (error) return <p className="text-sm text-destructive">Não foi possível carregar (código: {error.code}).</p>;
  return <FundosManager items={(data ?? []) as ProjectionBackground[]} />;
}

export default function FundosPage() {
  return (
    <div>
      <h1 className="mb-1 font-display text-xl font-extrabold text-primary uppercase">Fundos da projeção</h1>
      <p className="mb-4 text-sm text-muted-foreground">
        Imagens (de preferência 16:9, deitadas) ou vídeos curtos em loop para o telão. O &quot;padrão&quot; de cada
        categoria entra sozinho quando o operador projeta aquele tipo de conteúdo.
      </p>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white/70" />}>
        <Fundos />
      </Suspense>
    </div>
  );
}
