import { Suspense } from "react";
import Image from "next/image";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { LoginForm } from "./login-form";

export const metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 p-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <Image src="/icons/icon-192.png" alt="" width={64} height={64} className="rounded-2xl" priority />
        <div>
          <h1 className="text-lg font-semibold">AD Belém Jardim Monte Alegre</h1>
          <p className="text-sm text-muted-foreground">Gestão, comunicação e projeção</p>
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Acesse sua conta</CardTitle>
          <CardDescription>
            Novas contas entram como membro. A administração libera os demais acessos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense>
            <LoginForm />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
