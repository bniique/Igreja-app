import { z } from "zod";

import { CHURCH_TITLES } from "@/lib/auth/roles";
import { DEPARTMENT_SLUGS } from "@/lib/departments";

/** Acessos especiais que o admin pode marcar (todo usuário já é "membro"). */
export const SPECIAL_ROLES = ["reception", "leader", "media", "projection", "pastor", "office", "admin"] as const;

export const updateAccessSchema = z.object({
  userId: z.uuid("Usuário inválido."),
  roles: z.array(z.enum(SPECIAL_ROLES)).default([]),
  department: z
    .string()
    .trim()
    .max(60, "Departamento muito longo.")
    .transform((v) => (v === "" ? null : v)),
  departments: z.array(z.enum(DEPARTMENT_SLUGS, { error: "Departamento inválido." })).default([]),
  churchTitle: z
    .union([z.enum(CHURCH_TITLES, { error: "Cargo inválido." }), z.literal("")])
    .transform((v) => (v === "" ? null : v)),
});

export type AccessFormState = { ok?: boolean; error?: string; savedAt?: number };

export type AdminUser = {
  id: string;
  full_name: string;
  email: string;
  roles: import("@/types/database").AppRole[];
  department: string | null;
  departments: string[] | null;
  church_title: string | null;
  created_at: string;
  last_sign_in_at: string | null;
};
