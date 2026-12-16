"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { parseLyrics } from "@/lib/setlist";

import { deleteSong, saveSong } from "../actions";

export function SongForm({
  song,
  canDelete,
}: {
  song?: { id: string; title: string; artist: string | null; lyrics: string };
  canDelete: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(song?.title ?? "");
  const [artist, setArtist] = useState(song?.artist ?? "");
  const [lyrics, setLyrics] = useState(song?.lyrics ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const slides = parseLyrics(lyrics);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const r = await saveSong(song?.id ?? null, { title, artist, lyrics });
      if (r.ok) router.push(`/app/louvores/acervo?musica=${r.id}`);
      else {
        setFormError(r.error);
        setErrors(r.fieldErrors ?? {});
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-4 shadow-sm">
      <div className="space-y-1.5">
        <Label htmlFor="title">Nome da música</Label>
        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} />
        {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="artist">Cantor / ministério (opcional)</Label>
        <Input id="artist" value={artist} onChange={(e) => setArtist(e.target.value)} maxLength={120} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="lyrics">Letra</Label>
        <Textarea
          id="lyrics"
          rows={14}
          value={lyrics}
          onChange={(e) => setLyrics(e.target.value)}
          placeholder={"Primeira parte…\n\nSegunda parte…\n\nRefrão…"}
        />
        <p className="text-xs text-muted-foreground">
          Deixe uma <strong>linha em branco</strong> entre as partes: cada parte vira um slide no telão.{" "}
          {slides.length > 0 && <strong className="text-primary">{slides.length} slide{slides.length > 1 ? "s" : ""}.</strong>}
        </p>
        {errors.lyrics && <p className="text-sm text-destructive">{errors.lyrics}</p>}
      </div>
      {formError && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Salvando…" : "Salvar no acervo"}
      </Button>
      {song && canDelete && (
        <Button
          type="button"
          variant="ghost"
          className="w-full text-destructive"
          disabled={pending}
          onClick={() => {
            if (!window.confirm("Excluir esta música do acervo?")) return;
            startTransition(async () => {
              const r = await deleteSong(song.id);
              if (r.ok) router.push("/app/louvores/acervo");
              else setFormError("Não foi possível excluir: ela pode estar em algum culto. Tire dos cultos primeiro.");
            });
          }}
        >
          <Trash2 /> Excluir do acervo
        </Button>
      )}
    </form>
  );
}
