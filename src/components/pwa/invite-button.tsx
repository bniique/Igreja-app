"use client";

import { UserRoundPlus } from "lucide-react";

import { buildInviteText, whatsappUrl } from "@/lib/share";

/** "Convidar alguém": abre o compartilhar do celular (ou o WhatsApp) com a mensagem pronta e o link do app. */
export function InviteButton() {
  async function invite() {
    const text = buildInviteText(window.location.origin);
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    window.open(whatsappUrl(text), "_blank", "noopener,noreferrer");
  }

  return (
    <button
      type="button"
      onClick={invite}
      className="mt-4 flex w-full items-center gap-3 rounded-xl border-2 border-dashed border-primary/30 bg-white/60 p-4 text-left text-primary active:bg-secondary"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <UserRoundPlus className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">Convidar alguém para o app</span>
        <span className="block text-xs text-muted-foreground">Manda o link com o passo a passo pelo WhatsApp</span>
      </span>
    </button>
  );
}
