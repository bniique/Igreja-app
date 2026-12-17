import type { ConvertDecision, ConvertStatus } from "@/types/database";

export const DECISION_LABELS: Record<ConvertDecision, string> = {
  accepted: "Aceitou Jesus",
  reconciled: "Reconciliação",
};

export const CONVERT_STATUS_LABELS: Record<ConvertStatus, string> = {
  new: "Novo",
  following: "Em acompanhamento",
  integrated: "Integrado à igreja",
  no_contact: "Sem contato",
};

/** Rótulos curtos para as abas (cabem em 4 colunas no celular). */
export const CONVERT_STATUS_TABS: Record<ConvertStatus, string> = {
  new: "Novos",
  following: "Acompa\u00ADnhando", // hífen invisível: só quebra em tela pequena
  integrated: "Integrados",
  no_contact: "Sem contato",
};

export const CONVERT_STATUS_ORDER: ConvertStatus[] = ["new", "following", "integrated", "no_contact"];

/** Só dígitos; aceita com ou sem 55. */
export function normalizePhone(raw: string) {
  return raw.replace(/\D/g, "");
}

export function whatsappLink(phone: string, text: string) {
  const digits = phone.length <= 11 ? `55${phone}` : phone;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function formatPhone(phone: string) {
  const p = phone.length > 11 ? phone.slice(-11) : phone;
  if (p.length === 11) return `(${p.slice(0, 2)}) ${p.slice(2, 7)}-${p.slice(7)}`;
  if (p.length === 10) return `(${p.slice(0, 2)}) ${p.slice(2, 6)}-${p.slice(6)}`;
  return phone;
}
