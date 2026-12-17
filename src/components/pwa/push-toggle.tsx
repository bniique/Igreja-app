"use client";

import { useEffect, useState, useTransition } from "react";
import { Bell } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getPushPublicKey, savePushSubscription } from "@/lib/push/actions";

const DISMISS_KEY = "notificacoes-agora-nao";

type State =
  | "carregando"
  | "sem-suporte"
  | "instalar"
  | "nao-configurado"
  | "bloqueado"
  | "desligado"
  | "ligado";

function base64UrlToBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as { standalone?: boolean }).standalone === true
  );
}

async function registration() {
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (
    reg ??
    navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    })
  );
}

/** Pergunta "Ativar notificações?" uma vez. Depois de ativar (ou de "Agora não"), não mostra mais nada:
 * para desligar, a pessoa usa os ajustes do celular. */
export function PushToggle() {
  const [state, setState] = useState<State>("carregando");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    let alive = true;
    (async () => {
      const supported =
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        "Notification" in window;
      let next: State;
      if (localStorage.getItem(DISMISS_KEY)) next = "ligado";
      else if (!supported)
        next = isIos() && !isStandalone() ? "instalar" : "sem-suporte";
      else if (!(await getPushPublicKey())) next = "nao-configurado";
      else if (Notification.permission === "denied") next = "bloqueado";
      else {
        const reg = await navigator.serviceWorker.getRegistration("/");
        const sub = await reg?.pushManager.getSubscription();
        next =
          sub && Notification.permission === "granted" ? "ligado" : "desligado";
      }
      if (alive) setState(next);
    })().catch(() => alive && setState("sem-suporte"));
    return () => {
      alive = false;
    };
  }, []);

  function enable() {
    setError(null);
    start(async () => {
      try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setState(permission === "denied" ? "bloqueado" : "desligado");
          return;
        }
        const key = await getPushPublicKey();
        if (!key) return setState("nao-configurado");
        const reg = await registration();
        await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();
        if (sub) {
          // inscrição antiga com outra chave: refaz
          const old = sub.options.applicationServerKey;
          const same =
            old &&
            btoa(String.fromCharCode(...new Uint8Array(old))) ===
              btoa(String.fromCharCode(...base64UrlToBytes(key)));
          if (!same) {
            await sub.unsubscribe();
            sub = null;
          }
        }
        sub ??= await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64UrlToBytes(key),
        });
        const json = sub.toJSON() as {
          endpoint: string;
          keys: { p256dh: string; auth: string };
        };
        const r = await savePushSubscription({
          endpoint: json.endpoint,
          keys: json.keys,
          userAgent: navigator.userAgent.slice(0, 300),
        });
        if (!r.ok) {
          setError(r.error);
          return;
        }
        setState("ligado");
      } catch {
        setError("Não foi possível ativar neste aparelho.");
      }
    });
  }

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, "1");
    setState("ligado");
  }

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
