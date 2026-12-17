/** O token de envio é derivado da chave privada (mesma conta no navegador do admin e no servidor). */
export const PUSH_TOKEN_PREFIX = "push:";

/** Conteúdo de uma notificação (o service worker mostra). */
export type PushMessage = {
  title: string;
  body: string;
  /** Página que abre ao tocar. */
  url: string;
  /** Notificações com a mesma tag se substituem. */
  tag?: string;
};
