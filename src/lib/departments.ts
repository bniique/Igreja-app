/** Departamentos com logo própria (arquivos em /public/departamentos). */
export const DEPARTMENTS = [
  { slug: "ufadeb", name: "UFADEB", logo: "/departamentos/ufadeb.webp" },
  { slug: "umadeb", name: "UMADEB", logo: "/departamentos/umadeb.webp" },
  { slug: "unadikids", name: "UNADIKIDS", logo: "/departamentos/unadikids.webp" },
  { slug: "creio", name: "CREIO", logo: "/departamentos/creio.webp" },
  { slug: "coral-ebenezer", name: "Coral Ebenézer", logo: "/departamentos/coral-ebenezer.webp" },
] as const;

export type DepartmentSlug = (typeof DEPARTMENTS)[number]["slug"];

export const DEPARTMENT_SLUGS = DEPARTMENTS.map((d) => d.slug) as [DepartmentSlug, ...DepartmentSlug[]];

export function getDepartment(slug: string | null | undefined) {
  return DEPARTMENTS.find((d) => d.slug === slug) ?? null;
}

/** Nomes dos departamentos da pessoa (marcados + "outro" em texto livre), sem repetir. */
export function departmentNames(departments: string[] | null | undefined, other?: string | null) {
  const names = (departments ?? []).map((d) => getDepartment(d)?.name ?? d);
  const extra = other?.trim();
  if (extra && !names.some((n) => n.toLowerCase() === extra.toLowerCase()) && !(departments ?? []).includes(extra.toLowerCase()))
    names.push(getDepartment(extra.toLowerCase())?.name ?? extra);
  return names;
}
