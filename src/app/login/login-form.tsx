"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { GoogleButton } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { signIn, signUp } from "./actions";
import type { AuthFormState } from "./schema";

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return <p className="text-sm text-destructive">{messages[0]}</p>;
}

export function LoginForm() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const googleFailed = params.get("erro") === "google";
  const [inState, inAction, inPending] = useActionState<
    AuthFormState,
    FormData
  >(signIn, {});
  const [upState, upAction, upPending] = useActionState<
    AuthFormState,
    FormData
  >(signUp, {});
  const state = mode === "signin" ? inState : upState;
  const pending = mode === "signin" ? inPending : upPending;

  return (
    <div className="flex flex-col gap-4">
      {googleFailed && (
        <p
          role="alert"
          className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
        >
          Não deu para entrar com o Google. Tente de novo ou use e-mail e senha.
        </p>
      )}
      <GoogleButton next={next} />
      <form
        action={mode === "signin" ? inAction : upAction}
        className="flex flex-col gap-4"
        noValidate
      >
        <input type="hidden" name="next" value={next} />
        {mode === "signup" && (
          <div className="grid gap-2">
            <Label htmlFor="fullName">Nome completo</Label>
            <Input id="fullName" name="fullName" autoComplete="name" required />
            <FieldError messages={state.fieldErrors?.fullName} />
          </div>
        )}
        <div className="grid gap-2">
          <Label htmlFor="email">E-mail</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
          />
          <FieldError messages={state.fieldErrors?.email} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password">Senha</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={
              mode === "signin" ? "current-password" : "new-password"
            }
            required
          />
          <FieldError messages={state.fieldErrors?.password} />
          {mode === "signin" && (
            <Link
              href="/recuperar-senha"
              className="justify-self-end text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              Esqueci minha senha
            </Link>
          )}
        </div>

        {state.error && (
          <p
            role="alert"
            className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          >
            {state.error}
          </p>
        )}
        {state.message && (
          <p role="status" className="rounded-md bg-secondary p-3 text-sm">
            {state.message}
          </p>
        )}

        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Aguarde…" : mode === "signin" ? "Entrar" : "Criar conta"}
        </Button>
        <Button
          type="button"
          variant="link"
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        >
          {mode === "signin"
            ? "Primeiro acesso? Criar conta"
            : "Já tenho conta. Entrar"}
        </Button>
      </form>
    </div>
  );
}
