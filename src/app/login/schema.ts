import { z } from "zod";

export const signInSchema = z.object({
  email: z.email("Informe um e-mail válido.").trim().toLowerCase(),
  password: z.string().min(1, "Informe a senha."),
  next: z.string().optional(),
});

export const signUpSchema = z.object({
  fullName: z.string().trim().min(3, "Informe seu nome completo."),
  email: z.email("Informe um e-mail válido.").trim().toLowerCase(),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
});

export type AuthFormState = {
  error?: string;
  message?: string;
  fieldErrors?: Partial<Record<"fullName" | "email" | "password", string[]>>;
};
