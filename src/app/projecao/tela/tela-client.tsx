"use client";

import { Stage } from "@/components/projecao/stage";
import { useProjectionReceiver } from "@/lib/projection/sync";

/** Saída do telão: recebe o que o operador manda. Duplo clique = tela cheia. */
export function TelaClient() {
  const { state } = useProjectionReceiver();
  return (
    <div
      className="fixed inset-0 cursor-none bg-black select-none"
      onDoubleClick={() => {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen().catch(() => {});
      }}
    >
      <Stage state={state} className="size-full" />
    </div>
  );
}
