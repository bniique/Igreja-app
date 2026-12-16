"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Pencil, Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type SongListItem = { id: string; title: string; artist: string | null; slides: string[]; canEdit: boolean };

function normalize(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function SongList({ songs, openId }: { songs: SongListItem[]; openId: string | null }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(openId);
  const list = useMemo(() => {
    const q = normalize(query.trim());
    return q ? songs.filter((s) => normalize(`${s.title} ${s.artist ?? ""} ${s.slides.join(" ")}`).includes(q)) : songs;
  }, [query, songs]);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="bg-white pl-9" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nome, cantor ou trecho da letra" />
      </div>
      <p className="text-xs text-muted-foreground">{list.length} música{list.length === 1 ? "" : "s"}</p>
      <ul className="space-y-2">
        {list.map((s) => {
          const isOpen = open === s.id;
          return (
            <li key={s.id} className="rounded-xl border bg-white">
              <button type="button" className="flex w-full items-center gap-2 p-3 text-left" onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen}>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{s.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.artist ?? "—"} · {s.slides.length ? `${s.slides.length} slides` : "sem letra"}
                  </p>
                </div>
                <ChevronDown className={cn("size-4 shrink-0 transition-transform", isOpen && "rotate-180")} />
              </button>
              {isOpen && (
                <div className="space-y-2 border-t p-3">
                  {s.slides.length === 0 && <p className="text-sm text-muted-foreground">Letra ainda não cadastrada.</p>}
                  {s.slides.map((t, i) => (
                    <p key={i} className="rounded-lg bg-muted/60 p-2 text-sm whitespace-pre-line">{t}</p>
                  ))}
                  {s.canEdit && (
                    <Link href={`/app/louvores/acervo/${s.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
                      <Pencil className="size-3.5" /> Editar letra
                    </Link>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
