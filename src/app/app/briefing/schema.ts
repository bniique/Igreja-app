import { z } from "zod";

import { FORMATS } from "@/lib/briefing";

export const briefingSchema = z
  .object({
    department: z.string().trim().min(2, "Informe o departamento.").max(60, "Nome muito longo."),
    eventName: z.string().trim().min(3, "Informe o nome do evento.").max(120, "Nome muito longo."),
    eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha a data do evento."),
    eventTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d/, "Informe o horário."),
    theme: z.string().trim().min(3, "Informe o tema oficial.").max(200, "Tema muito longo."),
    verse: z.string().trim().min(3, "Informe o versículo base.").max(200, "Versículo muito longo."),
    confirmedNames: z
      .string()
      .trim()
      .min(3, "Informe os nomes confirmados (preletor, cantores, dirigentes).")
      .max(500, "Texto muito longo."),
    formats: z.array(z.enum(FORMATS as [string, ...string[]])).min(1, "Escolha pelo menos um formato."),
    notes: z
      .string()
      .trim()
      .max(1000, "Use no máximo 1000 caracteres.")
      .optional()
      .transform((v) => (v ? v : null)),
    isUrgent: z.boolean(),
    urgencyReason: z
      .string()
      .trim()
      .max(500, "Use no máximo 500 caracteres.")
      .optional()
      .transform((v) => (v ? v : null)),
  })
  .superRefine((v, ctx) => {
    if (v.isUrgent && (!v.urgencyReason || v.urgencyReason.length < 10)) {
      ctx.addIssue({ code: "custom", path: ["urgencyReason"], message: "Explique a urgência (mínimo 10 letras)." });
    }
  });

export type BriefingInput = z.input<typeof briefingSchema>;

export type BriefingResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };
