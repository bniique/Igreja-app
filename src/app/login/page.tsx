import { Suspense } from "react";
import Link from "next/link";

import { Brasao } from "@/components/app/brand";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { LoginForm } from "./login-form";

export const metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <div className="bg-marble flex min-h-dvh flex-col">
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-4 py-10">
        <div className="flex flex-col items-center gap-4 text-center">
          <Brasao size={120} priority />
          <div className="text-primary">
            <h1 className="font-display text-2xl font-extrabold tracking-wide">AD BELÉM 06</h1>
            <p className="mt-1 text-sm font-medium tracking-[0.2em] uppercase">Jardim Monte Alegre</p>
          </div>
        </div>
        <Card className="border-white/60 bg-white/85 backdrop-blur">
          <CardHeader>
            <CardTitle className="font-display text-base font-medium text-primary uppercase">
              Acesse sua conta
            </CardTitle>
            <CardDescription>
              Avisos, festividades, programação e tudo da igreja, num lugar só.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Suspense>
              <LoginForm />
            </Suspense>
          </CardContent>
        </Card>
        <p className="text-center text-xs text-muted-foreground">
          <Link href="/privacidade" className="underline underline-offset-4">
            Política de Privacidade
          </Link>
        </p>
      </main>
    </div>
  );
}
