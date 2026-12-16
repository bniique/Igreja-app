import { WifiOff } from "lucide-react";

export const metadata = { title: "Sem conexão" };

export default function OfflinePage() {
  return (
    <div className="bg-marble flex min-h-dvh">
      <main className="mx-auto flex max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
        <WifiOff className="size-10 text-primary" aria-hidden />
        <h1 className="font-display text-lg font-extrabold text-primary uppercase">Você está sem internet</h1>
        <p className="text-sm text-muted-foreground">
          Verifique a conexão e tente de novo. A projeção continua funcionando com os dados salvos no
          computador.
        </p>
      </main>
    </div>
  );
}
