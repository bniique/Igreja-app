import { formatLongDate } from "@/lib/dates";

/** Portfólio da mídia (fotos e vídeos dos cultos). */
export const BEHANCE_URL = "https://www.behance.net/mdiamontealegre";

export const CHURCH_HASHTAGS = "#ADBelemJardimMonteAlegre #ADBJardimMonteAlegre";

/** "19:30:00" → "19h30" */
export function formatEventTime(time: string | null | undefined) {
  if (!time) return null;
  const [h, m] = time.split(":");
  return m && m !== "00" ? `${h}h${m}` : `${h}h`;
}

type ShareableAnnouncement = {
  title: string;
  description?: string | null;
  event_date?: string | null;
  event_time?: string | null;
  theme?: string | null;
  preacher?: string | null;
  singers?: string | null;
};

/** Texto pronto para o WhatsApp (negrito com *...*), sempre terminando com as hashtags da igreja. */
export function buildAnnouncementText(a: ShareableAnnouncement) {
  const lines = [`*${a.title.trim().toUpperCase()}*`];
  const time = formatEventTime(a.event_time);
  if (a.event_date) {
    const date = formatLongDate(a.event_date);
    lines.push(`📅 ${date.charAt(0).toUpperCase()}${date.slice(1)}${time ? ` às ${time}` : ""}`);
  } else if (time) {
    lines.push(`🕖 ${time}`);
  }
  if (a.theme) lines.push(`📖 Tema: ${a.theme}`);
  if (a.preacher) lines.push(`🎙️ Preletor: ${a.preacher}`);
  if (a.singers) lines.push(`🎶 Cantores: ${a.singers}`);
  if (a.description) lines.push("", a.description.trim());
  lines.push("", "📍 AD Belém Jardim Monte Alegre - Setor 06", "", CHURCH_HASHTAGS);
  return lines.join("\n");
}

export function buildGalleryText(a: { title: string; event_date?: string | null; gallery_url?: string | null; reels_url?: string | null }) {
  const lines = [`*${a.title.trim().toUpperCase()}* — como foi! 🙌`];
  if (a.event_date) {
    const date = formatLongDate(a.event_date);
    lines.push(`📅 ${date.charAt(0).toUpperCase()}${date.slice(1)}`);
  }
  if (a.gallery_url) lines.push("", `📸 Fotos: ${a.gallery_url}`);
  if (a.reels_url) lines.push(`🎬 Vídeo: ${a.reels_url}`);
  lines.push("", CHURCH_HASHTAGS);
  return lines.join("\n");
}

export function whatsappUrl(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
