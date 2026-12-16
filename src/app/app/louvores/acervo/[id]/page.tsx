import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { lyricsToText } from "@/lib/setlist";
import { createClient } from "@/lib/supabase/server";

import { SongForm } from "../song-form";

export const metadata = { title: "Editar música" };

async function Editar({ params }: { params: PageProps<"/app/louvores/acervo/[id]">["params"] }) {
  const [me, { id }] = await Promise.all([requireProfile(["leader", "media"]), params]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: song } = await supabase.from("songs").select("id, title, artist, lyrics_slides, created_by").eq("id", id).maybeSingle();
  if (!song) notFound();
  const isMedia = hasRole(me.roles, "media");
  if (!isMedia && song.created_by !== me.id) {
    return <p className="rounded-2xl bg-white/80 p-5 text-sm">Só a mídia ou quem cadastrou esta música pode editar a letra.</p>;
  }
  return (
    <SongForm
      song={{ id: song.id, title: song.title, artist: song.artist, lyrics: lyricsToText(song.lyrics_slides) }}
      canDelete={isMedia}
    />
  );
}

export default function EditarMusicaPage({ params }: PageProps<"/app/louvores/acervo/[id]">) {
  return (
    <div>
      <Link href="/app/louvores/acervo" className="mb-2 inline-flex items-center gap-1 text-sm text-primary">
        <ArrowLeft className="size-4" /> Acervo
      </Link>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Editar música</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Editar params={params} />
      </Suspense>
    </div>
  );
}
