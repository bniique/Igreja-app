"use client";

import { useState } from "react";
import { Megaphone, PartyPopper } from "lucide-react";

import { AnnouncementCard } from "@/components/mural/announcement-card";
import { cn } from "@/lib/utils";
import type { Announcement } from "@/types/database";

type Tab = "avisos" | "festividades";

export function MuralFeed({ items, canEdit }: { items: Announcement[]; canEdit: boolean }) {
  const festividades = items.filter((a) => a.is_festivity);
  const avisos = items.filter((a) => !a.is_festivity);
  const [tab, setTab] = useState<Tab>(avisos.length === 0 && festividades.length > 0 ? "festividades" : "avisos");
  const list = tab === "avisos" ? avisos : festividades;

  const tabs: { id: Tab; label: string; icon: typeof Megaphone; count: number }[] = [
    { id: "avisos", label: "Avisos", icon: Megaphone, count: avisos.length },
    { id: "festividades", label: "Festividades", icon: PartyPopper, count: festividades.length },
  ];

  return (
    <div>
      <div role="tablist" className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-white/80 p-1 shadow-sm">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "flex h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors",
              tab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground",
            )}
          >
            <t.icon className="size-4" aria-hidden />
            {t.label}
            {t.count > 0 && (
              <span className={cn("rounded-full px-1.5 text-xs", tab === t.id ? "bg-white/25" : "bg-secondary")}>{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="rounded-2xl bg-white/80 p-6 text-center text-sm text-muted-foreground">
          {tab === "avisos" ? "Nenhum aviso no momento." : "Nenhuma festividade marcada por enquanto."}
        </p>
      ) : (
        <div className="space-y-4">
          {list.map((a) => (
            <AnnouncementCard key={a.id} announcement={a} canEdit={canEdit} />
          ))}
        </div>
      )}
    </div>
  );
}
