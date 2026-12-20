"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { authErrorMessage } from "@/app/login/auth-errors";
import { createClient } from "@/lib/supabase/server";

import { askCodeSchema, resetSchema, type ResetState } from "./schema";

/** Passo 1: manda o código para o e-mail (a mensagem é a mesma exista a conta ou não). */
export async function askCode(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const parsed = askCodeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { step: "email", fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email);
  if (error) {
    console.error("Falha ao enviar código de senha", { code: error.code, status: error.status, message: error.message });
    return { step: "email", email: parsed.data.email, error: authErrorMessage(error, "Não foi possível enviar o código.") };
  }
  return {
    step: "code",
    email: parsed.data.email,
    message: "Se esse e-mail tiver conta no app, chegou um código nele. Confira também a caixa de spam.",
  };
}

/** Passo 2: confere o código, entra na conta e grava a senha nova. */
export async function resetPassword(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const parsed = resetSchema.safeParse(Object.fromEntries(formData));
  const email = String(formData.get("email") ?? "");
  if (!parsed.success) return { step: "code", email, fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { error: otpError } = await supabase.auth.verifyOtp({
    email: parsed.data.email,
    token: parsed.data.code,
    type: "recovery",
  });
  if (otpError) {
    console.error("Código de senha recusado", { code: otpError.code, status: otpError.status });
    return { step: "code", email, error: "Código errado ou vencido. Confira o número ou peça um código novo." };
  }
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    console.error("Falha ao gravar senha nova", { code: error.code, status: error.status, message: error.message });
    return { step: "code", email, error: authErrorMessage(error, "Não foi possível trocar a senha.") };
  }
  redirect("/app");
}
