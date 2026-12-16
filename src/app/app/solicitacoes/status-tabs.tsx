"use client";

import { useState } from "react";

import { AdminRequestCard, type AdminRequestView } from "@/components/solicitacoes/admin-request-card";
import { REQUEST_STATUS_LABELS, REQUEST_STATUS_ORDER } from "@/lib/admin-requests";
import { cn } from "@/lib/utils";
import type { RequestStatus } from "@/types/database";

export function StatusTabs({ requests, mode, meId }: { requests: AdminRequestView[]; mode: "admin" | "viewer"; meId: string }) {
  const [tab, setTab] = useState<RequestStatus>("pending");
  const list = requests.filter((r) => r.status === tab);
  return (
    <div>
      <div role="tablist" className="mb-4 grid grid-cols-4 gap-1 rounded-xl bg-white/85 p-1 shadow-sm">
        {REQUEST_STATUS_ORDER.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={tab === s}
            onClick={() => setTab(s)}
            className={cn(
              "flex flex-col items-center rounded-lg py-2 text-[11px] font-semibold",
              tab === s ? "bg-primary text-primary-foreground" : "text-muted-foreground",
            )}
          >
            <span className="text-base font-extrabold">{requests.filter((r) => r.status === s).length}</span>
            {REQUEST_STATUS_LABELS[s]}s
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="rounded-2xl bg-white/80 p-6 text-center text-sm text-muted-foreground">Nenhuma solicitação aqui.</p>
      ) : (
        <div className="space-y-3">
          {list.map((r) => (
            <AdminRequestCard key={r.id} request={r} mode={mode} meId={meId} />
          ))}
        </div>
      )}
    </div>
  );
}
