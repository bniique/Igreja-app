"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { notifyNewMember } from "@/lib/push/new-member";
import { createClient } from "@/lib/supabase/server";

import { authErrorMessage } from "./auth-errors";
import { signInSchema, signUpSchema, type AuthFormState } from "./schema";

/** Aceita apenas caminhos internos para evitar redirecionamento aberto. */
function safeNext(next: string | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/app";
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    console.error("Falha no login", { code: error.code, status: error.status, message: error.message });
    return { error: authErrorMessage(error, "Não foi possível entrar.") };
  }

  redirect(safeNext(parsed.data.next));
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.fullName } },
  });
  if (error) {
    console.error("Falha no cadastro", { code: error.code, status: error.status, message: error.message });
    return { error: authErrorMessage(error, "Não foi possível criar a conta.") };
  }
  if (data.user) await notifyNewMember(data.user.id, parsed.data.fullName);
  if (!data.session) {
    return { message: "Conta criada! Confirme pelo link enviado ao seu e-mail e depois entre." };
  }
  redirect("/app");
}
