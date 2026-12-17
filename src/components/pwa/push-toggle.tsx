"use client";

import { Bell } from "lucide-react";

import { Button } from "@/components/ui/button";

import { usePush } from "./use-push";

/** Pergunta "Ativar notificações?" uma vez. Depois de ativar (ou de "Agora não"), não mostra mais nada:
 * para desligar, a pessoa usa os ajustes do celular. */
export function PushToggle() {
  const { state, error, pending, enable, dismiss } = usePush();

  if (state !== "instalar" && state !== "desligado") return null;

  return (
    <div className="mb-4 flex items-start gap-3 rounded-xl bg-white/90 p-3 shadow-sm">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Bell className="size-5" aria-hidden />
      </span>
      <div className="flex-1 space-y-2 text-sm">
        <p className="font-medium">Deseja ativar as notificações?</p>
        {state === "instalar" && (
          <p className="text-xs text-muted-foreground">
            No iPhone, primeiro instale o app: no Safari toque em{" "}
            <b>Compartilhar</b> → <b>Adicionar à Tela de Início</b>, e abra pelo
            ícone.
          </p>
        )}
        {state === "desligado" && (
          <>
            <p className="text-xs text-muted-foreground">
              Pedidos, respostas e lembretes chegam mesmo com o app fechado.
            </p>
          </>
        )}
        <div className="flex flex-wrap gap-2">
          {state === "desligado" && (
            <Button size="sm" onClick={enable} disabled={pending}>
              <Bell /> {pending ? "Ativando…" : "Ativar notificações"}
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={dismiss}
            disabled={pending}
          >
            Agora não
          </Button>
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
    </div>
  );
}
