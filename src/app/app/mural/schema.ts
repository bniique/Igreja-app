import { z } from "zod";

import { DEPARTMENT_SLUGS } from "@/lib/departments";
import { getSupabaseEnv } from "@/lib/supabase/env";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use no máximo ${max} caracteres.`)
    .optional()
    .transform((v) => (v ? v : null));

const optionalLink = z
  .string()
  .trim()
  .max(500, "Link muito longo.")
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || /^https:\/\/\S+$/i.test(v), "Cole um link completo, começando com https://");

/** Endereço público dos cartazes no nosso Supabase (só aceitamos imagens enviadas pelo app). */
export function postersPublicPrefix() {
  return `${getSupabaseEnv().url}/storage/v1/object/public/posters/`;
}

export const announcementSchema = z
  .object({
    kind: z.enum(["aviso", "festividade"], { error: "Escolha: aviso ou festividade." }),
    title: z.string().trim().min(3, "Informe o título (mínimo 3 letras).").max(120, "Título muito longo."),
    description: optionalText(2000),
    eventDate: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v : null))
      .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Data inválida."),
    eventTime: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v.slice(0, 5) : null))
      .refine((v) => v === null || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "Horário inválido."),
    theme: optionalText(200),
    preacher: optionalText(200),
    singers: optionalText(300),
    posterUrl: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v : null))
      .refine((v) => v === null || v.startsWith(postersPublicPrefix()), "Cartaz inválido. Envie a imagem pelo app."),
    department: z
      .string()
      .optional()
      .transform((v) => (v ? v : null))
      .refine((v) => v === null || (DEPARTMENT_SLUGS as readonly string[]).includes(v), "Departamento inválido."),
    galleryUrl: optionalLink,
    reelsUrl: optionalLink,
    showOnMural: z.boolean().default(true),
    showOnPulpit: z.boolean().default(false),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "festividade" && !v.eventDate) {
      ctx.addIssue({ code: "custom", path: ["eventDate"], message: "Festividade precisa de data." });
    }
    if (!v.showOnMural && !v.showOnPulpit) {
      ctx.addIssue({ code: "custom", path: ["showOnMural"], message: "Escolha pelo menos um: mural ou púlpito." });
    }
    if (v.eventTime && !v.eventDate) {
      ctx.addIssue({ code: "custom", path: ["eventDate"], message: "Informe a data junto com o horário." });
    }
  });

export type AnnouncementInput = z.input<typeof announcementSchema>;

export type MuralResult =
  | { ok: true; id: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
