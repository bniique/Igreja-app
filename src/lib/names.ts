const TITLES =
  /^(pr|pra|pb|ev|dc|dca|miss|irm|irmã|irmão|pastor|pastora|presbítero|diácono|diaconisa|evangelista|missionária?)\.?$/i;

/** Primeiro nome; com título na frente, mantém o título ("Pr. José Silva" → "Pr. José"). */
export function firstName(full: string | null | undefined) {
  const words = (full ?? "").trim().split(/\s+/).filter(Boolean);
  const titleCount = words.findIndex((w) => !TITLES.test(w));
  return titleCount > 0 ? words.slice(0, titleCount + 1).join(" ") : (words[0] ?? "");
}
