import { z } from "zod";

import { CHURCH_TITLES } from "@/lib/auth/roles";

/** Acessos especiais que o admin pode marcar (todo usuário já é "membro"). */
export const SPECIAL_ROLES = ["reception", "leader", "media", "projection", "admin"] as const;

export const updateAccessSchema = z.object({
  userId: z.uuid("Usuário inválido."),
  roles: z.array(z.enum(SPECIAL_ROLES)).default([]),
  department: z
    .string()
    .trim()
    .max(60, "Departamento muito longo.")
    .transform((v) => (v === "" ? null : v)),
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
  church_title: string | null;
  created_at: string;
  last_sign_in_at: string | null;
};
