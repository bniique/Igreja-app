import { Brasao } from "@/components/app/brand";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { ResetForm } from "./reset-form";

export const metadata = { title: "Esqueci minha senha" };

export default function RecuperarSenhaPage() {
  return (
    <div className="bg-marble flex min-h-dvh flex-col">
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-4 py-10">
        <div className="flex justify-center">
          <Brasao size={88} priority />
        </div>
        <Card className="border-white/60 bg-white/85 backdrop-blur">
          <CardHeader>
            <CardTitle className="font-display text-base font-medium text-primary uppercase">Esqueci minha senha</CardTitle>
          </CardHeader>
          <CardContent>
            <ResetForm />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
