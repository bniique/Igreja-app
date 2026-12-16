"use client";

import { useEffect } from "react";

/** Registra o service worker (instalação PWA + página offline). */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((error) => console.error("Falha ao registrar o service worker", error));
  }, []);
  return null;
}
