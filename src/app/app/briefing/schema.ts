import { z } from "zod";

import { FORMATS } from "@/lib/briefing";

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use no máximo ${max} caracteres.`)
    .optional()
    .transform((v) => (v ? v : null));

/** Festividade e evento viram pedido de arte/cobertura (media_requests). */
export const briefingSchema = z
  .object({
    kind: z.enum(["festividade", "evento"]),
    department: z.string().trim().min(2, "Informe o departamento.").max(60, "Nome muito longo."),
    eventName: z.string().trim().min(3, "Informe o nome.").max(120, "Nome muito longo."),
    eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha a data."),
    eventTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d/, "Informe o horário."),
    location: optional(200),
    theme: optional(200),
    verse: optional(200),
    confirmedNames: optional(500),
    formats: z.array(z.enum(FORMATS as [string, ...string[]])).min(1, "Escolha pelo menos um item."),
    notes: optional(1000),
    publishOnMural: z.boolean(),
    readOnPulpit: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "festividade") {
      if (!v.theme || v.theme.length < 3) ctx.addIssue({ code: "custom", path: ["theme"], message: "Informe o tema oficial." });
      if (!v.verse || v.verse.length < 3) ctx.addIssue({ code: "custom", path: ["verse"], message: "Informe o versículo base." });
      if (!v.confirmedNames || v.confirmedNames.length < 3)
        ctx.addIssue({ code: "custom", path: ["confirmedNames"], message: "Informe preletor, cantores e dirigentes." });
    } else if (!v.notes || v.notes.length < 5) {
      ctx.addIssue({ code: "custom", path: ["notes"], message: "Conte como vai ser o evento." });
    }
  });

export type BriefingInput = z.input<typeof briefingSchema>;

export type BriefingResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };
