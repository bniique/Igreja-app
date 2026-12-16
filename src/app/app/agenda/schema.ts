import { z } from "zod";

import { DEPARTMENT_SLUGS } from "@/lib/departments";

export const eventSchema = z
  .object({
    title: z.string().trim().min(3, "Informe o nome do evento.").max(120, "Nome muito longo."),
    department: z.string().trim().min(2, "Informe o departamento.").max(60, "Nome muito longo."),
    eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha a data."),
    shift: z.enum(["manha", "tarde", "noite"], { error: "Escolha o turno." }),
    startTime: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v.slice(0, 5) : null))
      .refine((v) => v === null || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "Horário inválido."),
    description: z
      .string()
      .trim()
      .max(1000, "Use no máximo 1000 caracteres.")
      .optional()
      .transform((v) => (v ? v : null)),
    visibility: z.enum(["all", "departments"]),
    visibleTo: z.array(z.enum(DEPARTMENT_SLUGS)).default([]),
  })
  .superRefine((v, ctx) => {
    if (v.visibility === "departments" && v.visibleTo.length === 0) {
      ctx.addIssue({ code: "custom", path: ["visibleTo"], message: "Marque quem pode ver." });
    }
  });

export type EventInput = z.input<typeof eventSchema>;

export type AgendaResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };
