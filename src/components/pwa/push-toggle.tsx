"use client";

import { useEffect, useState, useTransition } from "react";
import { Bell, BellOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  getPushPublicKey,
  removePushSubscription,
  savePushSubscription,
  sendTestPush,
} from "@/lib/push/actions";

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

/** Cartão "Receber avisos no celular" (some quando já está ligado, ficando só uma linha discreta). */
export function PushToggle({ canTest = false }: { canTest?: boolean }) {
  const [state, setState] = useState<State>("carregando");
  const [error, setError] = useState<string | null>(null);
  const [tested, setTested] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    let alive = true;
    (async () => {
      const supported =
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        "Notification" in window;
      let next: State;
      if (!supported)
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

  function disable() {
    start(async () => {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("desligado");
    });
  }

  if (
    state === "carregando" ||
    state === "sem-suporte" ||
    state === "nao-configurado"
  )
    return null;

  if (state === "ligado") {
    return (
      <p className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <Bell className="size-3.5" aria-hidden /> Notificações ativadas neste
        celular ·{" "}
        {canTest && (
          <>
            <button
              type="button"
              disabled={pending}
              className="underline"
              onClick={() =>
                start(async () => {
                  await sendTestPush();
                  setTested(true);
                })
              }
            >
              {tested ? "teste enviado" : "enviar teste"}
            </button>
            {" · "}
          </>
        )}
        <button
          type="button"
          onClick={disable}
          disabled={pending}
          className="underline"
        >
          desativar
        </button>
      </p>
    );
  }

  return (
    <div className="mb-4 flex items-start gap-3 rounded-xl bg-white/90 p-3 shadow-sm">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {state === "bloqueado" ? (
          <BellOff className="size-5" aria-hidden />
        ) : (
          <Bell className="size-5" aria-hidden />
        )}
      </span>
      <div className="flex-1 space-y-2 text-sm">
        <p className="font-medium">Receber avisos no celular</p>
        {state === "instalar" && (
          <p className="text-xs text-muted-foreground">
            No iPhone, primeiro instale o app: no Safari toque em{" "}
            <b>Compartilhar</b> → <b>Adicionar à Tela de Início</b>, e abra pelo
            ícone.
          </p>
        )}
        {state === "bloqueado" && (
          <p className="text-xs text-muted-foreground">
            As notificações estão bloqueadas. Libere nas configurações do
            celular (Notificações → AD Belém) e volte aqui.
          </p>
        )}
        {state === "desligado" && (
          <>
            <p className="text-xs text-muted-foreground">
              Pedidos, respostas e lembretes chegam mesmo com o app fechado.
            </p>
            <Button size="sm" onClick={enable} disabled={pending}>
              <Bell /> {pending ? "Ativando…" : "Ativar notificações"}
            </Button>
          </>
        )}
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
    </div>
  );
}
