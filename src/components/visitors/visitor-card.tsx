"use client";

import { Check, MapPin, Trash2, Undo2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatTime } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Visitor } from "@/types/database";

/** Campos que as telas de visitantes exibem (o link público só recebe estes). */
export type VisitorView = Pick<
  Visitor,
  | "id"
  | "service_date"
  | "names"
  | "children"
  | "has_congregation"
  | "congregation_name"
  | "is_invited"
  | "invited_by"
  | "city"
  | "presented"
  | "created_at"
>;

export function sortVisitors<T extends VisitorView>(list: T[], pendingFirst = false) {
  return [...list].sort((a, b) => {
    if (pendingFirst && a.presented !== b.presented) return a.presented ? 1 : -1;
    return a.created_at.localeCompare(b.created_at);
  });
}

export function VisitorCard({
  visitor: v,
  mode,
  onTogglePresented,
  onDelete,
}: {
  visitor: VisitorView;
  mode: "recepcao" | "pulpito";
  onTogglePresented?: () => void;
  onDelete?: () => void;
}) {
  const big = mode === "pulpito";
  return (
    <li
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
        {onDelete && (
          <Button
            size="icon"
            variant="ghost"
            onClick={onDelete}
            aria-label={`Excluir ${v.names}`}
            className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
          >
            <Trash2 />
          </Button>
        )}
      </div>

      {mode === "pulpito" &&
        onTogglePresented &&
        (v.presented ? (
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-sm font-medium text-emerald-700">
              <Check className="size-4" aria-hidden /> Já apresentado
            </span>
            <Button size="sm" variant="outline" onClick={onTogglePresented}>
              <Undo2 /> Desfazer
            </Button>
          </div>
        ) : (
          <Button size="lg" className="w-full text-base" onClick={onTogglePresented}>
            <Check /> Marcar como apresentado
          </Button>
        ))}
    </li>
  );
}
