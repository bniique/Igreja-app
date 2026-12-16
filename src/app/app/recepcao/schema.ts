import { z } from "zod";

import type { Visitor } from "@/types/database";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use no máximo ${max} caracteres.`)
    .optional()
    .transform((v) => (v ? v : null));

export const visitorSchema = z
  .object({
    names: z
      .string()
      .trim()
      .min(2, "Informe o nome do visitante (ou da família).")
      .max(200, "Nome muito longo."),
    children: optionalText(200),
    hasCongregation: z.boolean({ error: "Escolha: tem congregação ou não." }),
    congregationName: optionalText(120),
    isInvited: z.boolean({ error: "Escolha: convidado ou veio sozinho(a)." }),
    invitedBy: optionalText(120),
    city: optionalText(80),
  })
  .superRefine((v, ctx) => {
    if (v.hasCongregation && !v.congregationName) {
      ctx.addIssue({ code: "custom", path: ["congregationName"], message: "Informe a congregação." });
    }
    if (v.isInvited && !v.invitedBy) {
      ctx.addIssue({ code: "custom", path: ["invitedBy"], message: "Informe quem convidou." });
    }
  });

export type VisitorInput = z.input<typeof visitorSchema>;

export type ActionResult =
  | { ok: true; visitor?: Visitor }
  | { ok: false; error: string; fieldErrors?: Partial<Record<keyof VisitorInput, string>> };
