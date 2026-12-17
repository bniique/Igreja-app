import type { BackgroundCategory, BackgroundMediaType } from "@/types/database";

/** O que pode aparecer no telão. */
export type SlideKind = "song" | "harpa" | "welcome" | "aviso" | "text" | "logo";

export type Slide = {
  kind: SlideKind;
  /** Texto principal (letra, nomes, aviso…). Linhas separadas por \n. */
  text: string;
  /** Linha menor acima do texto (ex.: "Sejam bem-vindos!"). */
  heading?: string | null;
  /** Rodapé discreto (ex.: título do louvor). */
  footer?: string | null;
};

export type StageBackground = {
  id: string;
  url: string;
  mediaType: BackgroundMediaType;
  overlay: number;
  category: BackgroundCategory;
};

/** Estado ao vivo enviado do controle para o telão. */
export type LiveState = {
  /** content = slide; background = só o fundo; black = tela preta. */
  mode: "content" | "background" | "black";
  slide: Slide | null;
  background: StageBackground | null;
  /** Muda a cada envio (o telão ignora mensagens velhas). */
  rev: number;
};

export const EMPTY_STATE: LiveState = { mode: "background", slide: null, background: null, rev: 0 };
