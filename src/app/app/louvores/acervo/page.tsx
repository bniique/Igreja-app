import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { hasAnyRole, hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { slideTexts } from "@/lib/setlist";
import { createClient } from "@/lib/supabase/server";

import { SongList, type SongListItem } from "./song-list";

export const metadata = { title: "Acervo de letras" };

async function Acervo({ searchParams }: { searchParams: PageProps<"/app/louvores/acervo">["searchParams"] }) {
  const [me, params] = await Promise.all([requireProfile(["leader", "media", "pastor", "projection"]), searchParams]);
  const isMedia = hasRole(me.roles, "media");
  const canAdd = hasAnyRole(me.roles, ["leader", "media"]);
  const supabase = await createClient();
  const { data, error } = await supabase.from("songs").select("id, title, artist, lyrics_slides, created_by").order("title").limit(2000);
  if (error) return <p className="text-sm text-destructive">Não foi possível carregar (código: {error.code}).</p>;
  const songs: SongListItem[] = (data ?? []).map((s) => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
    slides: slideTexts(s.lyrics_slides),
    canEdit: isMedia || (s.created_by === me.id && hasRole(me.roles, "leader")),
  }));
  const openId = typeof params.musica === "string" ? params.musica : null;

  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-white/80 p-3 text-xs text-muted-foreground">
        Letras guardadas pela igreja. Cada música é cadastrada uma vez e fica pronta para o telão nos próximos cultos.
      </p>
      {canAdd && (
        <Button asChild size="lg" className="w-full">
          <Link href="/app/louvores/acervo/nova"><Plus /> Cadastrar música</Link>
        </Button>
      )}
      {songs.length === 0 ? (
        <p className="rounded-2xl bg-white/80 p-5 text-center text-sm text-muted-foreground">O acervo ainda está vazio.</p>
      ) : (
        <SongList songs={songs} openId={openId} />
      )}
    </div>
  );
}

export default function AcervoPage({ searchParams }: PageProps<"/app/louvores/acervo">) {
  return (
    <div>
      <Link href="/app/louvores" className="mb-2 inline-flex items-center gap-1 text-sm text-primary">
        <ArrowLeft className="size-4" /> Louvores
      </Link>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Acervo de letras</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Acervo searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
