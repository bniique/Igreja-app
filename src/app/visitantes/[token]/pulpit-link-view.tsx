"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Clock, Link2Off, Users } from "lucide-react";

import { PulpitAnnouncements, type PulpitAnnouncement } from "@/components/visitors/pulpit-announcements";
import { sortVisitors, VisitorCard, type VisitorView } from "@/components/visitors/visitor-card";
import { churchToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/client";

const POLL_MS = 5000;

const LINK_ERRORS: Record<string, { title: string; text: string }> = {
  LINK_EXPIRADO: { title: "Este link expirou", text: "Ele valia só para o culto do dia. Peça um novo QR Code à recepção." },
  LINK_CANCELADO: { title: "Este link foi cancelado", text: "Peça um novo QR Code à recepção." },
  LINK_INVALIDO: { title: "Link inválido", text: "Confira se o link está completo ou peça um novo QR Code à recepção." },
};

function linkError(message: string | undefined) {
  const key = Object.keys(LINK_ERRORS).find((k) => message?.includes(k));
  return key ? LINK_ERRORS[key] : null;
}

/** Lista dos visitantes aberta pelo QR Code (sem login), atualizada a cada 5 s. */
export function PulpitLinkView({ token }: { token: string }) {
  const supabase = useMemo(() => createClient(), []);
  const [visitors, setVisitors] = useState<VisitorView[] | null>(null);
  const [fatal, setFatal] = useState<{ title: string; text: string } | null>(null);
  const [offline, setOffline] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [avisos, setAvisos] = useState<PulpitAnnouncement[]>([]);

  const refresh = useCallback(async () => {
    const { data, error } = await supabase.rpc("pulpit_link_visitors", { _token: token });
    if (error) {
      const known = linkError(error.message);
      if (known) setFatal(known);
      else setOffline(true);
      return;
    }
    setOffline(false);
    setVisitors(data as VisitorView[]);
    const av = await supabase.rpc("pulpit_link_announcements", { _token: token });
    if (!av.error) setAvisos(av.data as PulpitAnnouncement[]);
  }, [supabase, token]);

  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      if (!stopped && document.visibilityState === "visible") await refresh();
    };
    tick();
    const id = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      stopped = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [refresh]);

  const list = useMemo(() => {
    if (!visitors) return [];
    const merged = visitors.map((v) => (v.id in overrides ? { ...v, presented: overrides[v.id] } : v));
    return sortVisitors(merged, true);
  }, [visitors, overrides]);

  async function toggle(v: VisitorView) {
    const next = !v.presented;
    setActionError(null);
    setOverrides((prev) => ({ ...prev, [v.id]: next }));
    const { error } = await supabase.rpc("pulpit_link_set_presented", {
      _token: token,
      _visitor_id: v.id,
      _presented: next,
    });
    if (error) {
      const known = linkError(error.message);
      if (known) setFatal(known);
      else setActionError("Não foi possível salvar. Verifique a internet e tente de novo.");
    }
    await refresh();
    setOverrides((prev) => {
      const rest = { ...prev };
      delete rest[v.id];
      return rest;
    });
  }

  if (fatal) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-white/90 px-6 py-12 text-center">
        <Link2Off className="size-10 text-muted-foreground" aria-hidden />
        <h2 className="font-display text-lg font-extrabold text-primary uppercase">{fatal.title}</h2>
        <p className="text-sm text-muted-foreground">{fatal.text}</p>
      </div>
    );
  }

  if (!visitors && offline) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-white/90 px-6 py-12 text-center">
        <Link2Off className="size-10 text-muted-foreground" aria-hidden />
        <h2 className="font-display text-lg font-extrabold text-primary uppercase">Não foi possível carregar</h2>
        <p className="text-sm text-muted-foreground">
          Verifique a internet. A página tenta de novo sozinha a cada 5 segundos.
        </p>
      </div>
    );
  }

  if (!visitors) {
    return (
      <div className="flex flex-col gap-2" aria-busy>
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-40 animate-pulse rounded-xl bg-white/70" />
        ))}
      </div>
    );
  }

  const presented = list.filter((v) => v.presented).length;

  return (
    <>
    <PulpitAnnouncements items={avisos} serviceDate={visitors[0]?.service_date ?? churchToday()} />
    <section className="flex flex-col gap-3" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {list.length} {list.length === 1 ? "cadastro" : "cadastros"} · {presented}{" "}
          {presented === 1 ? "apresentado" : "apresentados"}
        </p>
        <span className="flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground">
          {offline ? (
            <>
              <span className="size-2 rounded-full bg-destructive" /> Sem conexão
            </>
          ) : (
            <>
              <Clock className="size-3.5" aria-hidden /> Atualiza sozinho
            </>
          )}
        </span>
      </div>

      {actionError && (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {actionError}
        </p>
      )}

      {list.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-white/70 bg-white/85 p-8 text-center text-sm text-muted-foreground">
          <Users className="size-6" aria-hidden />
          Nenhum visitante cadastrado ainda. A lista atualiza sozinha.
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {list.map((v) => (
            <VisitorCard key={v.id} visitor={v} mode="pulpito" onTogglePresented={() => toggle(v)} />
          ))}
        </ul>
      )}
    </section>
    </>
  );
}
