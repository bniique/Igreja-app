import type { SecretaryMessageStatus } from "@/types/database";

export const SECRETARY_TOPICS = [
  "Dúvida",
  "Carta / declaração",
  "Cadastro de membro",
  "Batismo",
  "Apresentação de criança",
  "Casamento",
  "Visita / aconselhamento",
  "Outro",
] as const;

export const SECRETARY_STATUS_LABELS: Record<SecretaryMessageStatus, string> = {
  open: "Aguardando resposta",
  answered: "Respondida",
  closed: "Encerrada",
};

export const SECRETARY_STATUS_ORDER: SecretaryMessageStatus[] = ["open", "answered", "closed"];
