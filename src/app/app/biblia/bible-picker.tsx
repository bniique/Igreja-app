"use client";

import { useState } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { BIBLE_BOOKS, BIBLE_VERSIONS, bibleChapterUrl, type BibleBook, type BibleVersionKey } from "@/lib/bible";
import { cn } from "@/lib/utils";

export function BiblePicker() {
  const [book, setBook] = useState<BibleBook | null>(null);
  const [chapter, setChapter] = useState<number | null>(null);
  const [verse, setVerse] = useState<number | null>(null);

  function pickChapter(c: number | null) {
    setChapter(c);
    setVerse(null);
  }

  if (!book) {
    return (
      <div className="space-y-4">
        {(["AT", "NT"] as const).map((t) => (
          <section key={t} className="space-y-2">
            <h2 className="font-display text-sm uppercase">{t === "AT" ? "Antigo Testamento" : "Novo Testamento"}</h2>
            <div className="grid grid-cols-2 gap-2">
              {BIBLE_BOOKS.filter((b) => b.testament === t).map((b) => (
                <button
                  key={b.code}
                  type="button"
                  onClick={() => {
                    setBook(b);
                    pickChapter(b.chapters === 1 ? 1 : null);
                  }}
                  className="rounded-lg border bg-white/80 px-3 py-2 text-left text-sm font-medium active:bg-primary/10"
                >
                  {b.name}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => {
          setBook(null);
          pickChapter(null);
        }}
        className="inline-flex items-center gap-1 text-sm text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden /> Trocar livro
      </button>
      <h2 className="font-display text-lg uppercase">
        {book.name}
        {chapter ? ` ${chapter}` : ""}
        {chapter && verse ? `:${verse}` : ""}
      </h2>

      {book.chapters > 1 && !chapter && (
        <div className="grid grid-cols-6 gap-2">
          {Array.from({ length: book.chapters }, (_, i) => i + 1).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={chapter === c}
              onClick={() => pickChapter(c)}
              className={cn(
                "h-10 rounded-lg border bg-white/80 text-sm font-medium",
                chapter === c && "border-primary bg-primary text-primary-foreground",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {chapter && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">Versículo (opcional)</p>
            {book.chapters > 1 && (
              <button type="button" onClick={() => pickChapter(null)} className="text-sm text-primary">
                Trocar capítulo
              </button>
            )}
          </div>
          <div className="grid grid-cols-6 gap-2">
            <button
              type="button"
              aria-pressed={verse === null}
              onClick={() => setVerse(null)}
              className={cn(
                "col-span-2 h-10 rounded-lg border bg-white/80 text-sm font-medium",
                verse === null && "border-primary bg-primary text-primary-foreground",
              )}
            >
              Capítulo todo
            </button>
            {Array.from({ length: book.verses[chapter - 1] ?? 0 }, (_, i) => i + 1).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={verse === v}
                onClick={() => setVerse(v)}
                className={cn(
                  "h-10 rounded-lg border bg-white/80 text-sm font-medium",
                  verse === v && "border-primary bg-primary text-primary-foreground",
                )}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      )}

      {chapter ? (
        <div className="sticky bottom-3 grid gap-2 rounded-xl bg-white/95 p-3 shadow-lg">
          {(Object.keys(BIBLE_VERSIONS) as BibleVersionKey[]).map((v, i) => (
            <a
              key={v}
              href={bibleChapterUrl(v, book.code, chapter, verse)}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: i === 0 ? "default" : "outline", size: "lg" }), "w-full")}
            >
              {BIBLE_VERSIONS[v].label}
              <ExternalLink aria-hidden />
            </a>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Escolha o capítulo.</p>
      )}
    </div>
  );
}
