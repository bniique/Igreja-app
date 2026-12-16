"use client";

import { useState } from "react";

import { RequestCard, type RequestView } from "@/components/briefing/request-card";
import { STATUS_LABELS, STATUS_ORDER } from "@/lib/briefing";
import { cn } from "@/lib/utils";
import type { MediaRequestStatus } from "@/types/database";

/** Kanban em abas (no celular, uma coluna por vez). Urgências pendentes primeiro, depois por data do evento. */
export function Kanban({ requests, readOnly }: { requests: RequestView[]; readOnly: boolean }) {
  const [tab, setTab] = useState<MediaRequestStatus>("briefing");
  const byStatus = (s: MediaRequestStatus) =>
    requests
      .filter((r) => r.status === s)
      .sort(
        (a, b) =>
          Number(b.is_urgent && b.urgency_accepted === null) - Number(a.is_urgent && a.urgency_accepted === null) ||
          a.event_date.localeCompare(b.event_date),
      );
  const list = byStatus(tab);

  return (
    <div>
      <div role="tablist" className="mb-4 grid grid-cols-4 gap-1 rounded-xl bg-white/85 p-1 shadow-sm">
        {STATUS_ORDER.map((s) => {
          const count = byStatus(s).length;
          const urgent = byStatus(s).some((r) => r.is_urgent && r.urgency_accepted === null);
          return (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={tab === s}
              onClick={() => setTab(s)}
              className={cn(
                "relative flex flex-col items-center justify-center rounded-lg py-2 text-[11px] leading-tight font-semibold",
                tab === s ? "bg-primary text-primary-foreground" : "text-muted-foreground",
              )}
            >
              <span className="text-base font-extrabold">{count}</span>
              {STATUS_LABELS[s]}
              {urgent && <span className="absolute top-1 right-1 size-2 rounded-full bg-warning" aria-label="tem urgência" />}
            </button>
          );
        })}
      </div>
      {list.length === 0 ? (
        <p className="rounded-2xl bg-white/80 p-6 text-center text-sm text-muted-foreground">Nada em “{STATUS_LABELS[tab]}”.</p>
      ) : (
        <div className="space-y-3">
          {list.map((r) => (
            <RequestCard key={r.id} request={r} mode={readOnly ? "viewer" : "media"} />
          ))}
        </div>
      )}
    </div>
  );
}
