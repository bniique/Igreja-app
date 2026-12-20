import { z } from "zod";

export const askCodeSchema = z.object({
  email: z.email("Informe um e-mail válido.").trim().toLowerCase(),
});

export const resetSchema = z
  .object({
    email: z.email("Informe um e-mail válido.").trim().toLowerCase(),
    code: z
      .string()
      .trim()
      .regex(/^\d{6,10}$/, "Digite o código de números que chegou no e-mail."),
    password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "As duas senhas não são iguais." });

export type ResetState = {
  step: "email" | "code";
  email?: string;
  error?: string;
  message?: string;
  fieldErrors?: Partial<Record<"email" | "code" | "password" | "confirm", string[]>>;
};
