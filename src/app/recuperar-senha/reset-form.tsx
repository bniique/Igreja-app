"use client";

import { useActionState } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { askCode, resetPassword } from "./actions";
import type { ResetState } from "./schema";

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return <p className="text-sm text-destructive">{messages[0]}</p>;
}

export function ResetForm() {
  const [askState, askAction, askPending] = useActionState<ResetState, FormData>(askCode, { step: "email" });
  const [resetState, resetAction, resetPending] = useActionState<ResetState, FormData>(resetPassword, { step: "code" });
  const onCodeStep = askState.step === "code";
  const email = askState.email ?? "";

  if (!onCodeStep) {
    return (
      <form action={askAction} className="flex flex-col gap-4" noValidate>
        <p className="text-sm text-muted-foreground">
          Digite o e-mail da sua conta. Vamos mandar um <strong>código de números</strong> para você criar uma senha nova.
        </p>
        <div className="grid gap-2">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" defaultValue={email} required />
          <FieldError messages={askState.fieldErrors?.email} />
        </div>
        {askState.error && (
          <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {askState.error}
          </p>
        )}
        <Button type="submit" size="lg" disabled={askPending}>
          {askPending ? "Enviando…" : "Enviar código"}
        </Button>
        <Button variant="link" asChild>
          <Link href="/login">Voltar para o login</Link>
        </Button>
      </form>
    );
  }

  const state = resetState.error || resetState.fieldErrors ? resetState : null;
  return (
    <form action={resetAction} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="email" value={email} />
      <p role="status" className="rounded-md bg-secondary p-3 text-sm">
        {askState.message}
      </p>
      <div className="grid gap-2">
        <Label htmlFor="code">Código do e-mail</Label>
        <Input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={10}
          className="text-center text-lg tracking-[0.3em]"
          required
        />
        <FieldError messages={state?.fieldErrors?.code} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Senha nova</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" required />
        <FieldError messages={state?.fieldErrors?.password} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="confirm">Repita a senha nova</Label>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
        <FieldError messages={state?.fieldErrors?.confirm} />
      </div>
      {state?.error && (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={resetPending}>
        {resetPending ? "Salvando…" : "Salvar senha nova e entrar"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Não chegou? Espere 1 minuto e{" "}
        <a href="/recuperar-senha" className="font-semibold text-primary underline">
          peça de novo
        </a>
        .
      </p>
    </form>
  );
}
