import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { ServiceCard } from "@/components/cultos/service-card";
import { Button } from "@/components/ui/button";
import { hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { churchToday, formatLongDate } from "@/lib/dates";
import { addDays, type ServiceOccurrence } from "@/lib/services";
import { loadOccurrences } from "@/lib/services-data";

export const metadata = { title: "Cultos e Banners" };

/** Quantos meses à frente dá para ver/programar. */
const MONTHS_AHEAD = 12;

const monthFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" });

function monthKey(iso: string) {
  return iso.slice(0, 7);
}

function shiftMonth(key: string, delta: number) {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

function lastDayOfMonth(key: string) {
  return addDays(`${shiftMonth(key, 1)}-01`, -1);
}

async function Cultos({ searchParams }: { searchParams: PageProps<"/app/cultos">["searchParams"] }) {
  const [me, params] = await Promise.all([requireProfile(), searchParams]);
  const canEdit = hasRole(me.roles, "media");
  const today = churchToday();
  const first = monthKey(today);
  const last = shiftMonth(first, MONTHS_AHEAD);

  const asked = typeof params.mes === "string" && /^\d{4}-\d{2}$/.test(params.mes) ? params.mes : first;
  const month = asked < first ? first : asked > last ? last : asked;
  const from = month === first ? today : `${month}-01`;
  const to = lastDayOfMonth(month);

  const result = await loadOccurrences(from, to);
  const label = monthFmt.format(new Date(`${month}-15T12:00:00Z`));

  const byDate = new Map<string, ServiceOccurrence[]>();
  if (result.ok) {
    for (const o of result.occurrences) byDate.set(o.date, [...(byDate.get(o.date) ?? []), o]);
  }

  return (
    <>
      <nav className="mb-4 flex items-center justify-between gap-2 rounded-xl bg-white/85 p-1.5 shadow-sm">
        <Button asChild variant="ghost" size="icon" aria-label="Mês anterior" className={month === first ? "invisible" : ""}>
          <Link href={`/app/cultos?mes=${shiftMonth(month, -1)}`}>
            <ChevronLeft />
          </Link>
        </Button>
        <p className="font-semibold first-letter:uppercase">{label}</p>
        <Button asChild variant="ghost" size="icon" aria-label="Próximo mês" className={month === last ? "invisible" : ""}>
          <Link href={`/app/cultos?mes=${shiftMonth(month, 1)}`}>
            <ChevronRight />
          </Link>
        </Button>
      </nav>

      {canEdit && (
        <p className="mb-4 rounded-xl bg-white/80 p-3 text-xs text-muted-foreground">
          Os banners abaixo já estão programados automaticamente. Para mudar, toque em <b>Trocar banner</b> e escolha
          se vale <b>só naquele dia</b> ou <b>daquele dia em diante</b>.
        </p>
      )}

      {!result.ok ? (
        <p className="rounded-2xl bg-white/80 p-6 text-center text-sm text-destructive">
          Não foi possível carregar os cultos (código: {result.code}).
        </p>
      ) : byDate.size === 0 ? (
        <p className="rounded-2xl bg-white/80 p-6 text-center text-sm text-muted-foreground">Nenhum culto neste período.</p>
      ) : (
        <div className="space-y-5">
          {[...byDate.entries()].map(([date, list]) => (
            <section key={date}>
              <h2 className="mb-2 text-sm font-bold text-primary first-letter:uppercase">
                {date === today ? "Hoje · " : ""}
                {formatLongDate(date)}
              </h2>
              <div className="space-y-3">
                {list.map((o) => (
                  <ServiceCard key={o.key} occurrence={o} canEdit={canEdit} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

export default function CultosPage({ searchParams }: PageProps<"/app/cultos">) {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Cultos e Banners</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Cultos searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
