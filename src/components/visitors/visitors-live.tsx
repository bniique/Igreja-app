"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Check, MapPin, Trash2, Undo2, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { deleteVisitor, setVisitorPresented } from "@/app/app/recepcao/actions";
import { formatTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { Visitor } from "@/types/database";

type Mode = "recepcao" | "pulpito";

function sortVisitors(list: Visitor[], pendingFirst = false) {
  return [...list].sort((a, b) => {
    if (pendingFirst && a.presented !== b.presented) return a.presented ? 1 : -1;
    return a.created_at.localeCompare(b.created_at);
  });
}

/** Lista dos visitantes do dia, atualizada em tempo real (Supabase Realtime). */
export function VisitorsLive({
  initial,
  serviceDate,
  mode,
  canDelete = false,
}: {
  initial: Visitor[];
  serviceDate: string;
  mode: Mode;
  canDelete?: boolean;
}) {
  // Mudanças vindas do Realtime ou de ações locais, aplicadas sobre a lista do servidor.
  const [changed, setChanged] = useState<Record<string, Visitor>>({});
  const [deleted, setDeleted] = useState<Set<string>>(() => new Set());

  const visitors = useMemo(() => {
    const byId = new Map(initial.map((v) => [v.id, v]));
    for (const v of Object.values(changed)) {
      if (v.service_date === serviceDate) byId.set(v.id, v);
    }
    for (const id of deleted) byId.delete(id);
    return sortVisitors([...byId.values()], mode === "pulpito");
  }, [initial, changed, deleted, serviceDate, mode]);

  const upsert = (row: Visitor) => setChanged((prev) => ({ ...prev, [row.id]: row }));
  const [live, setLive] = useState<"conectando" | "ao-vivo" | "offline">("conectando");
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`visitors:${serviceDate}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "visitors", filter: `service_date=eq.${serviceDate}` },
        (payload) => upsert(payload.new as Visitor),
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "visitors", filter: `service_date=eq.${serviceDate}` },
        (payload) => upsert(payload.new as Visitor),
      )
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "visitors" }, (payload) => {
        const id = (payload.old as Partial<Visitor>).id;
        if (id) setDeleted((prev) => new Set(prev).add(id));
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setLive("ao-vivo");
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setLive("offline");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [serviceDate]);

  function togglePresented(v: Visitor) {
    const next = !v.presented;
    setError(null);
    upsert({ ...v, presented: next });
    startTransition(async () => {
      const result = await setVisitorPresented(v.id, next);
      if (!result.ok) {
        setError(result.error);
        upsert(v);
      }
    });
  }

  function remove(v: Visitor) {
    if (!window.confirm(`Excluir o cadastro de "${v.names}"?`)) return;
    setError(null);
    setDeleted((prev) => new Set(prev).add(v.id));
    startTransition(async () => {
      const result = await deleteVisitor(v.id);
      if (!result.ok) {
        setError(result.error);
        setDeleted((prev) => {
          const next = new Set(prev);
          next.delete(v.id);
          return next;
        });
      }
    });
  }

  const presentedCount = visitors.filter((v) => v.presented).length;
  const big = mode === "pulpito";

  return (
    <section className="flex flex-col gap-3" aria-live="polite">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-sm font-extrabold tracking-wide whitespace-nowrap text-primary uppercase">
            Visitantes de hoje
          </h2>
          <span
            className={cn(
              "flex items-center gap-1.5 text-xs whitespace-nowrap",
              live === "ao-vivo" ? "text-emerald-700" : "text-muted-foreground",
            )}
            title="Atualização automática"
          >
            <span
              className={cn(
                "size-2 rounded-full",
                live === "ao-vivo" ? "animate-pulse bg-emerald-500" : live === "offline" ? "bg-destructive" : "bg-muted-foreground",
              )}
            />
            {live === "ao-vivo" ? "Ao vivo" : live === "offline" ? "Sem conexão" : "Conectando"}
          </span>
        </div>
        {visitors.length > 0 && (
          <p className="text-sm text-muted-foreground">
            {visitors.length} {visitors.length === 1 ? "cadastro" : "cadastros"} · {presentedCount}{" "}
            {presentedCount === 1 ? "apresentado" : "apresentados"}
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {visitors.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-white/70 bg-white/85 p-8 text-center text-sm text-muted-foreground">
          <Users className="size-6" aria-hidden />
          Nenhum visitante cadastrado ainda hoje.
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {visitors.map((v) => (
            <li
              key={v.id}
              className={cn(
                "flex gap-3 rounded-xl border border-white/70 bg-white/90 p-4 shadow-sm transition-opacity",
                big ? "flex-col" : "items-start",
                v.presented && "opacity-60",
              )}
            >
              <div className="flex min-w-0 flex-1 items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className={cn("font-semibold break-words", big ? "text-xl" : "text-base")}>{v.names}</p>
                  {v.children && (
                    <p className={cn("break-words text-foreground", big ? "text-lg" : "text-sm")}>
                      com os filhos {v.children}
                    </p>
                  )}
                  <p className={cn("text-muted-foreground", big ? "text-base" : "text-sm")}>
                    {v.has_congregation ? v.congregation_name : "Sem congregação"}
                    {" · "}
                    {v.is_invited ? `Convidado(a) por ${v.invited_by}` : "Veio sozinho(a)"}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                    <span>{formatTime(v.created_at)}</span>
                    {v.city && (
                      <span className="flex items-center gap-1">
                        <MapPin className="size-3" aria-hidden />
                        {v.city}
                      </span>
                    )}
                  </p>
                </div>
                {mode === "recepcao" && v.presented && (
                  <Badge variant="secondary" className="shrink-0">
                    <Check /> Apresentado
                  </Badge>
                )}
                {canDelete && (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => remove(v)}
                    aria-label={`Excluir ${v.names}`}
                    className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>

              {mode === "pulpito" &&
                (v.presented ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                      <Check className="size-4" aria-hidden /> Já apresentado
                    </span>
                    <Button size="sm" variant="outline" onClick={() => togglePresented(v)}>
                      <Undo2 /> Desfazer
                    </Button>
                  </div>
                ) : (
                  <Button size="lg" className="w-full text-base" onClick={() => togglePresented(v)}>
                    <Check /> Marcar como apresentado
                  </Button>
                ))}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
