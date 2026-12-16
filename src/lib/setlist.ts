import type { AccompanimentType, LyricSlide } from "@/types/database";

export const ACCOMPANIMENT_LABELS: Record<AccompanimentType, string> = {
  orchestra: "Orquestra da Igreja",
  playback: "Playback",
};

export const PLAYBACK_URL_RE = /^https:\/\/([a-z0-9-]+\.)*(youtube\.com|youtu\.be|drive\.google\.com)\//i;

/** Texto da letra → slides (cada bloco separado por linha em branco vira um slide). */
export function parseLyrics(text: string): LyricSlide[] {
  return text
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((t) => ({ text: t }));
}

/** Slides → texto para editar. Aceita também o formato antigo (array de strings). */
export function lyricsToText(slides: unknown): string {
  if (!Array.isArray(slides)) return "";
  return slides
    .map((s) => (typeof s === "string" ? s : typeof s === "object" && s && "text" in s ? String((s as LyricSlide).text) : ""))
    .filter(Boolean)
    .join("\n\n");
}

export function slideTexts(slides: unknown): string[] {
  const t = lyricsToText(slides);
  return t ? t.split("\n\n") : [];
}

export type SetlistView = {
  id: string;
  service_date: string;
  service_schedule_id: string | null;
  department: string;
  accompaniment_type: AccompanimentType;
  playback_url: string | null;
  notes: string | null;
  order_index: number;
  created_by: string | null;
  custom_title: string | null;
  harpa_number: number | null;
  song: { id: string; title: string; artist: string | null; lyrics_slides: unknown } | null;
  hymn: { title_pt: string } | null;
  creator: { full_name: string } | null;
};

export function setlistTitle(i: Pick<SetlistView, "song" | "hymn" | "harpa_number" | "custom_title">) {
  if (i.song) return i.song.title;
  if (i.harpa_number) return i.hymn ? i.hymn.title_pt : `Hino ${i.harpa_number}`;
  return i.custom_title ?? "Louvor";
}

export function setlistSubtitle(i: Pick<SetlistView, "song" | "harpa_number">) {
  if (i.harpa_number) return `Harpa Cristã nº ${i.harpa_number}`;
  if (i.song?.artist) return i.song.artist;
  return null;
}

/** Texto da lista para mandar no grupo da orquestra / som (termina com as hashtags da igreja). */
export function buildSetlistText(
  serviceLabel: string,
  groups: { department: string; items: SetlistView[] }[],
  hashtags: string,
) {
  const lines = [`🎵 *Louvores — ${serviceLabel}*`, ""];
  for (const g of groups) {
    lines.push(`*${g.department}*`);
    g.items.forEach((it, i) => {
      const sub = setlistSubtitle(it);
      const acc = it.accompaniment_type === "playback" ? `Playback: ${it.playback_url ?? ""}` : "Orquestra";
      lines.push(`${i + 1}. ${setlistTitle(it)}${sub ? ` (${sub})` : ""} — ${acc}${it.notes ? ` · ${it.notes}` : ""}`);
    });
    lines.push("");
  }
  lines.push(hashtags);
  return lines.join("\n");
}
