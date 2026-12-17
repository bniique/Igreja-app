/**
 * Bíblia: não hospedamos o texto (ARC © SBB, RVR1960 © Sociedades Bíblicas Unidas).
 * Abrimos o capítulo no app/site da Bíblia (YouVersion / bible.com), que é gratuito.
 */

export type BibleBook = { code: string; name: string; chapters: number; testament: "AT" | "NT" };

const RAW: [string, string, number][] = [
  ["GEN", "Gênesis", 50], ["EXO", "Êxodo", 40], ["LEV", "Levítico", 27], ["NUM", "Números", 36],
  ["DEU", "Deuteronômio", 34], ["JOS", "Josué", 24], ["JDG", "Juízes", 21], ["RUT", "Rute", 4],
  ["1SA", "1 Samuel", 31], ["2SA", "2 Samuel", 24], ["1KI", "1 Reis", 22], ["2KI", "2 Reis", 25],
  ["1CH", "1 Crônicas", 29], ["2CH", "2 Crônicas", 36], ["EZR", "Esdras", 10], ["NEH", "Neemias", 13],
  ["EST", "Ester", 10], ["JOB", "Jó", 42], ["PSA", "Salmos", 150], ["PRO", "Provérbios", 31],
  ["ECC", "Eclesiastes", 12], ["SNG", "Cânticos", 8], ["ISA", "Isaías", 66], ["JER", "Jeremias", 52],
  ["LAM", "Lamentações", 5], ["EZK", "Ezequiel", 48], ["DAN", "Daniel", 12], ["HOS", "Oseias", 14],
  ["JOL", "Joel", 3], ["AMO", "Amós", 9], ["OBA", "Obadias", 1], ["JON", "Jonas", 4],
  ["MIC", "Miqueias", 7], ["NAM", "Naum", 3], ["HAB", "Habacuque", 3], ["ZEP", "Sofonias", 3],
  ["HAG", "Ageu", 2], ["ZEC", "Zacarias", 14], ["MAL", "Malaquias", 4],
  ["MAT", "Mateus", 28], ["MRK", "Marcos", 16], ["LUK", "Lucas", 24], ["JHN", "João", 21],
  ["ACT", "Atos", 28], ["ROM", "Romanos", 16], ["1CO", "1 Coríntios", 16], ["2CO", "2 Coríntios", 13],
  ["GAL", "Gálatas", 6], ["EPH", "Efésios", 6], ["PHP", "Filipenses", 4], ["COL", "Colossenses", 4],
  ["1TH", "1 Tessalonicenses", 5], ["2TH", "2 Tessalonicenses", 3], ["1TI", "1 Timóteo", 6],
  ["2TI", "2 Timóteo", 4], ["TIT", "Tito", 3], ["PHM", "Filemom", 1], ["HEB", "Hebreus", 13],
  ["JAS", "Tiago", 5], ["1PE", "1 Pedro", 5], ["2PE", "2 Pedro", 3], ["1JN", "1 João", 5],
  ["2JN", "2 João", 1], ["3JN", "3 João", 1], ["JUD", "Judas", 1], ["REV", "Apocalipse", 22],
];

export const BIBLE_BOOKS: BibleBook[] = RAW.map(([code, name, chapters], i) => ({
  code,
  name,
  chapters,
  testament: i < 39 ? "AT" : "NT",
}));

/** Versões no YouVersion (id numérico + sigla usada na URL). */
export const BIBLE_VERSIONS = {
  arc: { id: 212, abbr: "ARC", label: "Ler em português (ARC)" },
  rvr: { id: 149, abbr: "RVR1960", label: "Leer en español (RVR 1960)" },
} as const;

export type BibleVersionKey = keyof typeof BIBLE_VERSIONS;

/** Link do capítulo no bible.com — no celular com o app instalado, abre direto no app da Bíblia. */
export function bibleChapterUrl(version: BibleVersionKey, bookCode: string, chapter: number) {
  const v = BIBLE_VERSIONS[version];
  return `https://www.bible.com/bible/${v.id}/${bookCode}.${chapter}.${v.abbr}`;
}
