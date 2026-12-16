import type { MediaFormat, MediaRequestStatus } from "@/types/database";

/** Antecedência pedida; com menos, o pedido entra como urgente (mesma regra do banco). */
export const LEAD_DAYS = 30;

export const FORMAT_LABELS: Record<MediaFormat, string> = {
  feed_4_5: "Feed 4:5",
  stories_9_16: "Stories 9:16",
  telao_16_9: "Telão 16:9",
  photo_coverage: "Cobertura Fotográfica",
  video_recording: "Gravação de Vídeo",
};

export const FORMATS = Object.keys(FORMAT_LABELS) as MediaFormat[];

export const STATUS_ORDER: MediaRequestStatus[] = ["briefing", "in_progress", "approval", "delivered"];

export const STATUS_LABELS: Record<MediaRequestStatus, string> = {
  briefing: "Briefing",
  in_progress: "Em Produção",
  approval: "Aprovação",
  delivered: "Entregue",
};
