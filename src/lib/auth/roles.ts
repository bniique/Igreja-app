import type { AppRole } from "@/types/database";

/** Cargos eclesiásticos (só identificação; não alteram permissões). */
export const CHURCH_TITLES = [
  "Pastor",
  "Pastora",
  "Evangelista",
  "Missionário(a)",
  "Presbítero",
  "Diácono",
  "Diaconisa",
  "Cooperador(a)",
  "Auxiliar",
] as const;

export const ROLE_LABELS: Record<AppRole, string> = {
  member: "Membro",
  reception: "Recepção",
  leader: "Líder de departamento",
  media: "Mídia",
  projection: "Projeção",
  pastor: "Pastor (vê tudo)",
  office: "Administrativo da igreja",
  admin: "Admin do app",
};

/** Mesma regra do banco (public.has_role): admin possui todas as roles. */
export function hasRole(roles: readonly AppRole[] | null | undefined, role: AppRole) {
  if (!roles) return false;
  return roles.includes("admin") || roles.includes(role);
}

export function hasAnyRole(
  roles: readonly AppRole[] | null | undefined,
  required: readonly AppRole[],
) {
  if (required.length === 0) return true;
  return required.some((role) => hasRole(roles, role));
}

/** Módulos do app mobile e quem pode acessá-los ([] = todos os logados). */
export const APP_MODULES = [
  { href: "/app/mural", label: "Mural e Festividades", roles: [] },
  { href: "/app/cultos", label: "Programação da Igreja", roles: [] },
  { href: "/app/galeria", label: "Galeria Pós-Culto (Behance)", roles: [] },
  { href: "/app/secretaria", label: "Fale com a Secretaria", roles: [] },
  { href: "/app/biblia", label: "Bíblia (ARC e RVR 1960)", roles: [] },
  { href: "/app/harpa", label: "Harpa Cristã", roles: [] },
  { href: "/app/ebd", label: "EBD — Escola Bíblica Dominical", roles: [] },
  { href: "/app/recepcao", label: "Recepção de Visitantes", roles: ["reception"] },
  { href: "/app/pulpito", label: "Visão de Púlpito", roles: ["leader", "reception", "pastor"] },
  { href: "/app/louvores", label: "Envio de Louvores", roles: ["leader", "media", "pastor", "projection"] },
  { href: "/app/briefing", label: "Pedidos para a Mídia", roles: ["leader", "office"] },
  { href: "/app/agendar-midia", label: "Agendar com a Mídia", roles: ["leader"] },
  { href: "/app/midia", label: "Painel da Mídia", roles: ["media", "pastor"] },
  { href: "/app/convertidos", label: "Novos Convertidos", roles: ["office", "pastor", "reception"] },
  { href: "/projecao/controle", label: "Projeção", roles: ["projection"] },
  { href: "/app/admin/usuarios", label: "Membros e Acessos", roles: ["admin"] },
] as const satisfies readonly { href: string; label: string; roles: readonly AppRole[] }[];

/** Prefixos de rota protegidos por role (verificados no servidor). */
export const ROUTE_ROLES: readonly { prefix: string; roles: readonly AppRole[] }[] = [
  ...APP_MODULES.filter((m) => m.roles.length > 0).map((m) => ({
    prefix: m.href,
    roles: m.roles,
  })),
  { prefix: "/projecao", roles: ["projection"] },
  { prefix: "/app/admin", roles: ["admin"] },
  { prefix: "/app/agenda", roles: ["leader", "pastor", "media"] },
  { prefix: "/app/solicitacoes", roles: ["leader", "pastor", "office"] },
];

export function canAccessPath(roles: readonly AppRole[] | null | undefined, pathname: string) {
  const rule = ROUTE_ROLES.find(
    (r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`),
  );
  return rule ? hasAnyRole(roles, rule.roles) : true;
}

/** Administrativo da igreja (ou admin do app): solicitações/dúvidas, pedidos de aviso, novos convertidos. */
export function isOffice(roles: readonly AppRole[] | null | undefined) {
  return hasRole(roles, "office");
}

/** Admin e pastor enxergam tudo (mesma regra de public.can_see_everything()). */
export function canSeeEverything(roles: readonly AppRole[] | null | undefined) {
  return !!roles && (roles.includes("admin") || roles.includes("pastor"));
}
