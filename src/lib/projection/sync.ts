"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { createClient } from "@/lib/supabase/client";

import { EMPTY_STATE, type LiveState } from "./types";

/**
 * Sincronização controle → telão.
 * 1) BroadcastChannel: mesma máquina, latência zero, funciona sem internet.
 * 2) Supabase Realtime (canal privado "projection:live", só a projeção transmite): telão em outra máquina/OBS.
 * O último estado fica no localStorage para o telão voltar igual se recarregar.
 */
const LOCAL_CHANNEL = "projecao";
const TOPIC = "projection:live";
const STORAGE_KEY = "projecao-estado";

type Message = { type: "state"; state: LiveState } | { type: "hello" };

function readStored(): LiveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? ({ ...EMPTY_STATE, ...JSON.parse(raw) } as LiveState) : EMPTY_STATE;
  } catch {
    return EMPTY_STATE;
  }
}

function store(state: LiveState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* sem espaço: segue sem guardar */
  }
}

type RemoteChannel = ReturnType<ReturnType<typeof createClient>["channel"]>;

function useChannels(onMessage: (m: Message, reply: (m: Message) => void) => void) {
  const local = useRef<BroadcastChannel | null>(null);
  const remote = useRef<RemoteChannel | null>(null);
  const handler = useRef(onMessage);
  const [online, setOnline] = useState(false);

  const send = useCallback((m: Message) => {
    local.current?.postMessage(m);
    void remote.current?.send({ type: "broadcast", event: "msg", payload: m });
  }, []);

  useEffect(() => {
    handler.current = onMessage;
  });

  useEffect(() => {
    const bc = "BroadcastChannel" in window ? new BroadcastChannel(LOCAL_CHANNEL) : null;
    if (bc) bc.onmessage = (e) => handler.current(e.data as Message, send);
    local.current = bc;

    const supabase = createClient();
    let cancelled = false;
    let channel: RemoteChannel | null = null;
    (async () => {
      await supabase.realtime.setAuth();
      if (cancelled) return;
      channel = supabase
        .channel(TOPIC, { config: { private: true, broadcast: { self: false } } })
        .on("broadcast", { event: "msg" }, ({ payload }) => handler.current(payload as Message, send))
        .subscribe((status) => setOnline(status === "SUBSCRIBED"));
      remote.current = channel;
    })();

    return () => {
      cancelled = true;
      bc?.close();
      if (channel) supabase.removeChannel(channel);
      remote.current = null;
    };
  }, [send]);

  return { send, online };
}

/** Controle: envia o estado e responde quando um telão novo pede o atual. */
export function useProjectionSender() {
  const [state, setState] = useState<LiveState>(EMPTY_STATE);
  const current = useRef(state);
  const { send, online } = useChannels((m, reply) => {
    if (m.type === "hello") reply({ type: "state", state: current.current });
  });

  useEffect(() => {
    const s = readStored();
    current.current = s;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restaura o que estava no telão
    setState(s);
  }, []);

  function update(patch: Partial<Omit<LiveState, "rev">>) {
    const next: LiveState = { ...current.current, ...patch, rev: Date.now() };
    current.current = next;
    setState(next);
    store(next);
    send({ type: "state", state: next });
  }

  return { state, update, online };
}

/** Telão: recebe o estado (e pede o atual ao abrir). */
export function useProjectionReceiver() {
  const [state, setState] = useState<LiveState>(EMPTY_STATE);
  const rev = useRef(0);
  const { send, online } = useChannels((m) => {
    if (m.type !== "state" || m.state.rev < rev.current) return;
    rev.current = m.state.rev;
    setState(m.state);
    store(m.state);
  });

  useEffect(() => {
    const s = readStored();
    rev.current = s.rev;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mostra o último estado conhecido
    setState(s);
    send({ type: "hello" });
    // pede de novo quando o canal remoto conectar
    const t = setTimeout(() => send({ type: "hello" }), 2500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { state, online };
}
