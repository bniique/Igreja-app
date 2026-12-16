import type { MuralRequestStatus } from "@/types/database";

export const MURAL_REQUEST_STATUS: Record<MuralRequestStatus, string> = {
  pending: "Aguardando a mídia",
  published: "Publicado no mural",
  dismissed: "Não publicado",
};
