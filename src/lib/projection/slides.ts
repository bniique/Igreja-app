import { formatLongDate } from "@/lib/dates";
import { setlistSubtitle, setlistTitle, slideTexts, type SetlistView } from "@/lib/setlist";
import type { Visitor } from "@/types/database";

import type { Slide } from "./types";

/** Um item que o operador abre na coluna do meio (louvor, aviso, boas-vindas…). */
export type DeckItem = { key: string; title: string; subtitle?: string | null; slides: Slide[] };

export type SongLike = { id: string; title: string; artist: string | null; lyrics_slides: unknown };

export type PulpitAnnouncement = {
  id: string;
  title: string;
  description: string | null;
  event_date: string | null;
  event_time: string | null;
  is_festivity: boolean;
};

/** Louvor do acervo: 1º slide com o título, depois um slide por estrofe. */
export function songDeck(song: SongLike, key = `song:${song.id}`): DeckItem {
  const verses = slideTexts(song.lyrics_slides);
  return {
    key,
    title: song.title,
    subtitle: song.artist,
    slides: [
      { kind: "song", text: song.title, footer: song.artist },
      ...verses.map((text): Slide => ({ kind: "song", text, footer: song.title })),
    ],
  };
}

/** Item do roteiro do culto (louvor enviado pelo departamento). */
export function setlistDeck(item: SetlistView): DeckItem {
  const title = setlistTitle(item);
  if (item.song) return { ...songDeck(item.song, `setlist:${item.id}`), subtitle: item.department };
  if (item.harpa_number) {
    // Letras da Harpa ainda não estão no app (direitos da CPAD): só o número.
    return {
      key: `setlist:${item.id}`,
      title,
      subtitle: setlistSubtitle(item),
      slides: [{ kind: "harpa", heading: "Harpa Cristã", text: `Hino nº ${item.harpa_number}`, footer: item.hymn?.title_pt ?? null }],
    };
  }
  return { key: `setlist:${item.id}`, title, subtitle: item.department, slides: [{ kind: "text", text: title }] };
}

function visitorFooter(v: Pick<Visitor, "has_congregation" | "congregation_name" | "city">) {
  const parts = [v.has_congregation ? v.congregation_name : null, v.city].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

/** Boas-vindas: um visitante (ou família) por slide, e um slide com todos. */
export function welcomeDeck(visitors: Visitor[]): DeckItem {
  const slides: Slide[] = visitors.map((v) => ({
    kind: "welcome",
    heading: "Sejam bem-vindos!",
    text: v.names,
    footer: visitorFooter(v),
  }));
  if (visitors.length > 1) {
    slides.unshift({ kind: "welcome", heading: "Sejam bem-vindos!", text: visitors.map((v) => v.names).join("\n") });
  }
  return { key: "welcome", title: "Boas-vindas aos visitantes", subtitle: `${visitors.length} cadastro(s)`, slides };
}

export function announcementSlide(a: PulpitAnnouncement): Slide {
  const when = [a.event_date ? formatLongDate(a.event_date) : null, a.event_time ? a.event_time.slice(0, 5) : null]
    .filter(Boolean)
    .join(" · ");
  return { kind: "aviso", heading: a.is_festivity ? "Festividade" : "Aviso", text: a.title, footer: when || null };
}

export function avisosDeck(list: PulpitAnnouncement[]): DeckItem {
  return { key: "avisos", title: "Avisos do dia", subtitle: `${list.length} aviso(s)`, slides: list.map(announcementSlide) };
}

/** Texto livre digitado pelo operador: blocos separados por linha em branco viram slides. */
export function freeTextDeck(text: string): DeckItem {
  const blocks = text
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  return { key: "texto", title: "Texto livre", slides: blocks.map((t): Slide => ({ kind: "text", text: t })) };
}

export const LOGO_SLIDE: Slide = { kind: "logo", text: "" };
