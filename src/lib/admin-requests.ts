import type { RequestStatus } from "@/types/database";

export const REQUEST_CATEGORIES = [
  "Dúvida",
  "Compra / material",
  "Manutenção / reparo",
  "Uso de espaço / sala",
  "Financeiro",
  "Documento / declaração",
  "Outro",
] as const;

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  pending: "Pendente",
  approved: "Aprovada",
  rejected: "Recusada",
  completed: "Concluída",
};

export const REQUEST_STATUS_ORDER: RequestStatus[] = ["pending", "approved", "completed", "rejected"];
