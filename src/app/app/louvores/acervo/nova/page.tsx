import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { requireProfile } from "@/lib/auth/session";

import { SongForm } from "../song-form";

export const metadata = { title: "Cadastrar música" };

async function Nova() {
  await requireProfile(["leader", "media"]);
  return <SongForm canDelete={false} />;
}

export default function NovaMusicaPage() {
  return (
    <div>
      <Link href="/app/louvores/acervo" className="mb-2 inline-flex items-center gap-1 text-sm text-primary">
        <ArrowLeft className="size-4" /> Acervo
      </Link>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Cadastrar música</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Nova />
      </Suspense>
    </div>
  );
}
