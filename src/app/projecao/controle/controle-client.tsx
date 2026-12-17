"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Image as ImageIcon, MonitorOff, RefreshCw, Search, Type, Wifi, WifiOff } from "lucide-react";

import { Stage } from "@/components/projecao/stage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatLongDate } from "@/lib/dates";
import { readCache, saveCache } from "@/lib/projection/cache";
import {
  avisosDeck,
  freeTextDeck,
  LOGO_SLIDE,
  setlistDeck,
  songDeck,
  welcomeDeck,
  type DeckItem,
  type PulpitAnnouncement,
  type SongLike,
} from "@/lib/projection/slides";
import { useProjectionSender } from "@/lib/projection/sync";
import type { StageBackground } from "@/lib/projection/types";
import type { SetlistView } from "@/lib/setlist";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { ProjectionBackground, Visitor } from "@/types/database";

const CATEGORY_LABELS: Record<ProjectionBackground["category"], string> = {
  louvores: "Louvores",
  harpa: "Harpa",
  biblia: "Bíblia",
  avisos: "Avisos",
  visitantes: "Visitantes",
};

type DayData = { setlist: SetlistView[]; visitors: Visitor[]; avisos: PulpitAnnouncement[] };

function toStageBg(b: ProjectionBackground): StageBackground {
  return { id: b.id, url: b.image_url, mediaType: b.media_type, overlay: Number(b.overlay_opacity), category: b.category };
}

/** Carrega do Supabase; se falhar (sem internet), usa o que ficou salvo no computador. */
function useProjectionData(date: string) {
  const [day, setDay] = useState<DayData>({ setlist: [], visitors: [], avisos: [] });
  const [songs, setSongs] = useState<SongLike[]>([]);
  const [backgrounds, setBackgrounds] = useState<ProjectionBackground[]>([]);
  const [status, setStatus] = useState<{ offline: boolean; savedAt: number | null; loading: boolean }>({
    offline: false,
    savedAt: null,
    loading: true,
  });

  const load = useCallback(
    async (onlyVisitors = false) => {
      const supabase = createClient();
      try {
        if (onlyVisitors) {
          const v = await supabase.from("visitors").select("*").eq("service_date", date).order("created_at");
          if (v.error) throw v.error;
          setDay((d) => {
            const next = { ...d, visitors: v.data as Visitor[] };
            void saveCache(`dia:${date}`, next);
            return next;
          });
          return;
        }
        setStatus((s) => ({ ...s, loading: true }));
        const [sl, vi, av, so, bg] = await Promise.all([
          supabase
            .from("service_setlist")
            .select("*, song:songs(id, title, artist, lyrics_slides), hymn:harpa_hymns(title_pt), creator:profiles!service_setlist_created_by_fkey(full_name)")
            .eq("service_date", date)
            .order("order_index"),
          supabase.from("visitors").select("*").eq("service_date", date).order("created_at"),
          supabase.rpc("pulpit_announcements", { _date: date }),
          supabase.from("songs").select("id, title, artist, lyrics_slides").order("title").limit(3000),
          supabase.from("projection_backgrounds").select("*").eq("is_active", true).order("category").order("title"),
        ]);
        const err = sl.error ?? vi.error ?? so.error ?? bg.error;
        if (err) throw err;
        const nextDay: DayData = {
          setlist: (sl.data ?? []) as unknown as SetlistView[],
          visitors: (vi.data ?? []) as Visitor[],
          avisos: av.error ? [] : ((av.data ?? []) as PulpitAnnouncement[]),
        };
        setDay(nextDay);
        setSongs((so.data ?? []) as SongLike[]);
        setBackgrounds((bg.data ?? []) as ProjectionBackground[]);
        await Promise.all([saveCache(`dia:${date}`, nextDay), saveCache("acervo", so.data ?? []), saveCache("fundos", bg.data ?? [])]);
        setStatus({ offline: false, savedAt: Date.now(), loading: false });
      } catch {
        const [d, s, b] = await Promise.all([
          readCache<DayData>(`dia:${date}`),
          readCache<SongLike[]>("acervo"),
          readCache<ProjectionBackground[]>("fundos"),
        ]);
        if (!onlyVisitors) {
          if (d) setDay(d.value);
          if (s) setSongs(s.value);
          if (b) setBackgrounds(b.value);
        }
        setStatus({ offline: true, savedAt: d?.savedAt ?? s?.savedAt ?? null, loading: false });
      }
    },
    [date],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carrega ao abrir/trocar a data
    void load();
    // visitantes chegam durante o culto: atualiza a cada 15 s
    const t = setInterval(() => void load(true), 15_000);
    return () => clearInterval(t);
  }, [load]);

  return { day, songs, backgrounds, status, reload: () => load() };
}

function normalize(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function ControleClient({ initialDate }: { initialDate: string }) {
  const [date, setDate] = useState(initialDate);
  const { day, songs, backgrounds, status, reload } = useProjectionData(date);
  const { state, update, online } = useProjectionSender();
  const [deck, setDeck] = useState<DeckItem | null>(null);
  const [liveKey, setLiveKey] = useState<{ deck: string; index: number } | null>(null);
  const [query, setQuery] = useState("");
  const [freeText, setFreeText] = useState("");

  const results = useMemo(() => {
    const q = normalize(query.trim());
    if (q.length < 2) return [];
    return songs
      .filter((s) => normalize(s.title).includes(q) || normalize(String(s.artist ?? "")).includes(q) || normalize(JSON.stringify(s.lyrics_slides)).includes(q))
      .slice(0, 30);
  }, [query, songs]);

  const groups = useMemo(() => {
    const map = new Map<string, SetlistView[]>();
    for (const it of day.setlist) map.set(it.department, [...(map.get(it.department) ?? []), it]);
    return [...map.entries()];
  }, [day.setlist]);

  const pendingVisitors = day.visitors.filter((v) => !v.presented);

  /** Escolhe o fundo padrão da categoria (se houver) quando muda o tipo de conteúdo. */
  function backgroundFor(kind: string): StageBackground | null {
    const cat: ProjectionBackground["category"] =
      kind === "welcome" ? "visitantes" : kind === "aviso" ? "avisos" : kind === "harpa" ? "harpa" : "louvores";
    const def = backgrounds.find((b) => b.category === cat && b.is_default) ?? null;
    return def ? toStageBg(def) : state.background;
  }

  function goLive(d: DeckItem, index: number) {
    const slide = d.slides[index];
    if (!slide) return;
    setLiveKey({ deck: d.key, index });
    const sameKind = state.slide?.kind === slide.kind;
    update({ mode: "content", slide, background: sameKind ? state.background : backgroundFor(slide.kind) });
  }

  function open(d: DeckItem, live = false) {
    setDeck(d);
    if (live) goLive(d, 0);
  }

  const step = useCallback(
    (dir: 1 | -1) => {
      if (!deck) return;
      const cur = liveKey?.deck === deck.key ? liveKey.index : -1;
      const next = Math.min(deck.slides.length - 1, Math.max(0, cur + dir));
      if (next !== cur) goLive(deck, next);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deck, liveKey, state, backgrounds],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select")) return;
      if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(e.key)) {
        e.preventDefault();
        step(1);
      } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) {
        e.preventDefault();
        step(-1);
      } else if (e.key === "b" || e.key === "B" || e.key === ".") {
        update({ mode: state.mode === "black" ? "content" : "black" });
      } else if (e.key === "Escape") {
        update({ mode: "background" });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const isLive = (d: DeckItem | null, i: number) =>
    !!d && liveKey?.deck === d.key && liveKey.index === i && state.mode === "content";

  return (
    <div className="flex h-dvh flex-col bg-neutral-950 text-neutral-100">
      <header className="flex flex-wrap items-center gap-3 border-b border-white/10 px-4 py-2">
        <h1 className="font-display text-sm uppercase">Controle da Projeção</h1>
        <Input
          type="date"
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
          className="h-8 w-40 border-white/20 bg-neutral-900 text-sm"
          aria-label="Data do culto"
        />
        <span className="text-xs text-neutral-400 first-letter:uppercase">{formatLongDate(date)}</span>
        <span className="ml-auto flex items-center gap-1 text-xs text-neutral-400">
          {status.offline ? (
            <>
              <WifiOff className="size-3.5 text-amber-400" aria-hidden /> Sem internet — usando dados salvos
            </>
          ) : (
            <>
              <Wifi className="size-3.5 text-emerald-400" aria-hidden /> Dados salvos no computador
            </>
          )}
          {" · "}
          {online ? "telão remoto conectado" : "telão remoto offline (mesma máquina funciona)"}
        </span>
        <Button size="sm" variant="ghost" onClick={reload} disabled={status.loading} className="h-8">
          <RefreshCw className={cn(status.loading && "animate-spin")} /> Atualizar
        </Button>
        <Button asChild size="sm" variant="secondary" className="h-8">
          <Link href="/projecao/tela" target="_blank">
            Abrir telão <ExternalLink />
          </Link>
        </Button>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(240px,1fr)_minmax(320px,1.5fr)_minmax(300px,1.1fr)] gap-px bg-white/10">
        {/* 1. Roteiro do culto */}
        <section className="min-h-0 overflow-y-auto bg-neutral-950 p-3">
          <h2 className="mb-2 text-xs font-semibold tracking-wide text-neutral-400 uppercase">Roteiro do culto</h2>

          <div className="space-y-4">
            <div>
              <h3 className="mb-1 text-xs text-neutral-500">Louvores dos departamentos</h3>
              {groups.length === 0 && <p className="text-xs text-neutral-600">Nenhum louvor enviado para este dia.</p>}
              {groups.map(([dept, items]) => (
                <div key={dept} className="mb-2">
                  <p className="text-[11px] font-semibold text-[#E0A52E] uppercase">{dept}</p>
                  {items.map((it) => {
                    const d = setlistDeck(it);
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => open(d)}
                        className={cn(
                          "block w-full rounded px-2 py-1.5 text-left text-sm hover:bg-white/10",
                          deck?.key === d.key && "bg-white/10",
                        )}
                      >
                        {d.title}
                        {d.subtitle && <span className="block text-[11px] text-neutral-500">{it.harpa_number ? d.subtitle : it.accompaniment_type === "playback" ? "Playback" : "Orquestra"}</span>}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <div>
              <h3 className="mb-1 text-xs text-neutral-500">
                Visitantes ({day.visitors.length}) {pendingVisitors.length > 0 && `· ${pendingVisitors.length} ainda não apresentado(s)`}
              </h3>
              {day.visitors.length === 0 ? (
                <p className="text-xs text-neutral-600">A recepção ainda não cadastrou visitantes.</p>
              ) : (
                <Button size="sm" className="mb-1 w-full" onClick={() => open(welcomeDeck(day.visitors), true)}>
                  Exibir boas-vindas
                </Button>
              )}
              {day.visitors.map((v, i) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    const d = welcomeDeck(day.visitors);
                    open(d, false);
                    goLive(d, day.visitors.length > 1 ? i + 1 : 0);
                  }}
                  className="block w-full rounded px-2 py-1 text-left text-sm hover:bg-white/10"
                >
                  {v.names}
                  {v.has_congregation && v.congregation_name && (
                    <span className="block text-[11px] text-neutral-500">{v.congregation_name}</span>
                  )}
                </button>
              ))}
            </div>

            <div>
              <h3 className="mb-1 text-xs text-neutral-500">Avisos ({day.avisos.length})</h3>
              {day.avisos.length === 0 ? (
                <p className="text-xs text-neutral-600">Nenhum aviso marcado para o púlpito.</p>
              ) : (
                <button
                  type="button"
                  onClick={() => open(avisosDeck(day.avisos))}
                  className={cn("block w-full rounded px-2 py-1.5 text-left text-sm hover:bg-white/10", deck?.key === "avisos" && "bg-white/10")}
                >
                  Avisos do dia
                  <span className="block text-[11px] text-neutral-500">{day.avisos.map((a) => a.title).join(" · ")}</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* 2. Busca e slides */}
        <section className="flex min-h-0 flex-col bg-neutral-950">
          <div className="space-y-2 border-b border-white/10 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-neutral-500" aria-hidden />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Buscar no acervo de letras (${songs.length} louvores)…`}
                className="border-white/20 bg-neutral-900 pl-8"
              />
            </div>
            {results.length > 0 && (
              <ul className="max-h-48 overflow-y-auto rounded border border-white/10">
                {results.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => {
                        open(songDeck(s));
                        setQuery("");
                      }}
                      className="block w-full px-2 py-1.5 text-left text-sm hover:bg-white/10"
                    >
                      {s.title}
                      {s.artist && <span className="ml-2 text-xs text-neutral-500">{s.artist}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {query.trim().length >= 2 && results.length === 0 && <p className="text-xs text-neutral-500">Nada encontrado no acervo.</p>}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {deck ? (
              <>
                <h2 className="mb-2 text-sm font-semibold">
                  {deck.title}
                  {deck.subtitle && <span className="ml-2 text-xs font-normal text-neutral-500">{deck.subtitle}</span>}
                </h2>
                {deck.slides.length === 0 && <p className="text-xs text-neutral-500">Sem slides.</p>}
                <div className="grid grid-cols-2 gap-2">
                  {deck.slides.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => goLive(deck, i)}
                      className={cn(
                        "relative min-h-20 rounded-lg border border-white/10 bg-neutral-900 p-2 text-left text-xs leading-snug whitespace-pre-line hover:border-white/40",
                        isLive(deck, i) && "border-red-500 ring-2 ring-red-500",
                      )}
                    >
                      <span className="absolute top-1 right-1.5 text-[10px] text-neutral-500">{i + 1}</span>
                      {s.heading && <span className="block text-[10px] text-[#E0A52E] uppercase">{s.heading}</span>}
                      {s.text}
                    </button>
                  ))}
                </div>
                {deck.slides.some((s) => s.kind === "harpa") && (
                  <p className="mt-3 text-xs text-neutral-500">
                    As letras da Harpa ainda não estão no sistema (direitos da CPAD): o telão mostra só o número do hino.
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-neutral-500">Escolha um louvor no roteiro, busque no acervo ou digite um texto abaixo.</p>
            )}
          </div>

          <div className="space-y-2 border-t border-white/10 p-3">
            <Textarea
              value={freeText}
              onChange={(e) => setFreeText(e.target.value)}
              placeholder="Texto livre (ex.: versículo lido pelo pregador). Linha em branco separa slides."
              rows={3}
              className="border-white/20 bg-neutral-900 text-sm"
            />
            <Button
              size="sm"
              variant="secondary"
              disabled={!freeText.trim()}
              onClick={() => open(freeTextDeck(freeText), true)}
            >
              <Type /> Projetar texto
            </Button>
          </div>
        </section>

        {/* 3. Ao vivo */}
        <section className="min-h-0 space-y-3 overflow-y-auto bg-neutral-950 p-3">
          <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-neutral-400 uppercase">
            <span className={cn("size-2 rounded-full", state.mode === "black" ? "bg-neutral-600" : "bg-red-500")} /> Ao vivo
          </h2>
          <Stage state={state} className="aspect-video w-full rounded-lg ring-1 ring-white/10" />

          <div className="grid grid-cols-2 gap-2">
            <Button variant={state.mode === "black" ? "destructive" : "secondary"} onClick={() => update({ mode: state.mode === "black" ? "content" : "black" })}>
              <MonitorOff /> Tela preta (B)
            </Button>
            <Button variant={state.mode === "background" ? "default" : "secondary"} onClick={() => update({ mode: "background" })}>
              <ImageIcon /> Só fundo (Esc)
            </Button>
            <Button variant="secondary" disabled={!state.slide} onClick={() => update({ mode: "content" })}>
              Voltar o texto
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setLiveKey(null);
                update({ mode: "content", slide: LOGO_SLIDE });
              }}
            >
              Logo da igreja
            </Button>
          </div>
          <p className="text-[11px] text-neutral-500">Setas ou Espaço: próximo/anterior slide · B: tela preta · Esc: só fundo.</p>

          <div>
            <h3 className="mb-1 text-xs text-neutral-500">Plano de fundo</h3>
            {backgrounds.length === 0 ? (
              <p className="text-xs text-neutral-600">
                Nenhum fundo cadastrado. A mídia cadastra em Painel da Mídia → Fundos da projeção.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => update({ background: null })}
                  className={cn("aspect-video rounded border border-white/10 bg-black text-[10px] text-neutral-400", !state.background && "ring-2 ring-red-500")}
                >
                  Preto
                </button>
                {backgrounds.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    title={`${b.title} (${CATEGORY_LABELS[b.category]})`}
                    onClick={() => update({ background: toStageBg(b) })}
                    className={cn(
                      "relative aspect-video overflow-hidden rounded border border-white/10",
                      state.background?.id === b.id && "ring-2 ring-red-500",
                    )}
                  >
                    {b.media_type === "video" ? (
                      <video src={b.image_url} muted className="size-full object-cover" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={b.image_url} alt="" className="size-full object-cover" />
                    )}
                    <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-1 text-[10px]">{b.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
