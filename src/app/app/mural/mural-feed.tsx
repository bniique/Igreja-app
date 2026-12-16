"use client";

import { useState } from "react";
import Link from "next/link";
import { Church, Megaphone, PartyPopper } from "lucide-react";

import { ServiceCard } from "@/components/cultos/service-card";
import type { ServiceOccurrence } from "@/lib/services";

import { AnnouncementCard } from "@/components/mural/announcement-card";
import { cn } from "@/lib/utils";
import type { Announcement } from "@/types/database";

type Tab = "cultos" | "avisos" | "festividades";

export function MuralFeed({
  items,
  services,
  canEdit,
}: {
  items: Announcement[];
  services: ServiceOccurrence[];
  canEdit: boolean;
}) {
  const festividades = items.filter((a) => a.is_festivity);
  const avisos = items.filter((a) => !a.is_festivity);
  const [tab, setTab] = useState<Tab>("cultos");
  const list = tab === "avisos" ? avisos : festividades;

  const tabs: { id: Tab; label: string; icon: typeof Megaphone; count: number }[] = [
    { id: "cultos", label: "Cultos", icon: Church, count: 0 },
    { id: "avisos", label: "Avisos", icon: Megaphone, count: avisos.length },
    { id: "festividades", label: "Festividades", icon: PartyPopper, count: festividades.length },
  ];

  return (
    <div>
      <div role="tablist" className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-white/80 p-1 shadow-sm">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "flex h-11 items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold transition-colors",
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

      {tab === "cultos" ? (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-muted-foreground">Próximos 7 dias</p>
          {services.length === 0 ? (
            <p className="rounded-2xl bg-white/80 p-6 text-center text-sm text-muted-foreground">Nenhum culto nos próximos dias.</p>
          ) : (
            services.map((o) => <ServiceCard key={o.key} occurrence={o} canEdit={canEdit} />)
          )}
          <Link href="/app/cultos" className="block rounded-xl bg-white/85 p-3 text-center text-sm font-semibold text-primary shadow-sm">
            Ver calendário completo →
          </Link>
        </div>
      ) : list.length === 0 ? (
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
