"use client";

import { useEffect, useState, useTransition } from "react";

import { getPushPublicKey, savePushSubscription } from "@/lib/push/actions";

export const DISMISS_KEY = "notificacoes-agora-nao";
/** Avisa os outros lugares da tela (guia e card da home) que as notificações mudaram. */
const CHANGED_EVENT = "notificacoes-mudou";

export type PushState =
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

export function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function isStandalone() {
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

/** Estado das notificações neste aparelho + ações de ativar e "Agora não". */
export function usePush() {
  const [state, setState] = useState<PushState>("carregando");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    let alive = true;
    (async () => {
      const supported =
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        "Notification" in window;
      let next: PushState;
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
    const onChange = (e: Event) => setState((e as CustomEvent<PushState>).detail);
    window.addEventListener(CHANGED_EVENT, onChange);
    return () => {
      alive = false;
      window.removeEventListener(CHANGED_EVENT, onChange);
    };
  }, []);

  function update(next: PushState) {
    window.dispatchEvent(new CustomEvent(CHANGED_EVENT, { detail: next }));
  }

  function enable() {
    setError(null);
    start(async () => {
      try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          update(permission === "denied" ? "bloqueado" : "desligado");
          return;
        }
        const key = await getPushPublicKey();
        if (!key) return update("nao-configurado");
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
        update("ligado");
      } catch {
        setError("Não foi possível ativar neste aparelho.");
      }
    });
  }

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, "1");
    update("ligado");
  }

  return { state, error, pending, enable, dismiss };
}
