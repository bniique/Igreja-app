import { Suspense } from "react";
import Link from "next/link";
import { BookOpenText } from "lucide-react";

import { WhatsAppIcon } from "@/components/app/whatsapp-icon";
import { SetlistItemCard } from "@/components/louvores/setlist-item-card";
import { Button } from "@/components/ui/button";
import { hasAnyRole, hasRole } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { churchToday, formatLongDate } from "@/lib/dates";
import { getDepartment } from "@/lib/departments";
import { addDays } from "@/lib/services";
import { loadOccurrences } from "@/lib/services-data";
import { buildSetlistText, type SetlistView } from "@/lib/setlist";
import { CHURCH_HASHTAGS, whatsappUrl } from "@/lib/share";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

import { SetlistForm, type SongOption } from "./setlist-form";

export const metadata = { title: "Envio de Louvores" };

const shortFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "short", day: "2-digit", month: "2-digit" });
function shortDate(iso: string) {
  return shortFmt.format(new Date(`${iso}T12:00:00Z`)).replace(".", "");
}

/** Próximo culto em que algum departamento da pessoa louva (para o líder já cair no culto certo). */
function myNextService<T extends { schedule: { department: string | null; setlist_departments?: string[] } }>(services: T[], mine: string[]) {
  if (!mine.length) return undefined;
  return services.find(
    (o) =>
      (o.schedule.department && mine.includes(o.schedule.department)) ||
      (o.schedule.setlist_departments ?? []).some((d) => mine.includes(d)),
  );
}

async function Louvores({ searchParams }: { searchParams: PageProps<"/app/louvores">["searchParams"] }) {
  const [me, params] = await Promise.all([
    requireProfile(["leader", "media", "pastor", "projection"]),
    searchParams,
  ]);
  const canSend = hasAnyRole(me.roles, ["leader", "media"]);
  const isMedia = hasRole(me.roles, "media");
  const today = churchToday();

  const occ = await loadOccurrences(today, addDays(today, 34));
  if (!occ.ok) return <p className="text-sm text-destructive">Não foi possível carregar (código: {occ.code}).</p>;
  const services = occ.occurrences.filter((o) => !o.cancelled);

  const dateParam = typeof params.data === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.data) ? params.data : null;
  const cultoParam = typeof params.culto === "string" ? params.culto : null;
  const chosen =
    services.find((o) => o.date === dateParam && o.schedule.id === cultoParam) ??
    (dateParam ? services.find((o) => o.date === dateParam) : undefined) ??
    (dateParam ? undefined : (myNextService(services, me.departments ?? []) ?? services[0]));
  const serviceDate = chosen?.date ?? dateParam ?? today;
  const scheduleId = chosen?.schedule.id ?? null;
  const serviceLabel = chosen
    ? `${chosen.schedule.name} · ${shortDate(chosen.date)} às ${chosen.schedule.start_time.slice(0, 5)}`
    : `Dia ${shortDate(serviceDate)}`;

  const supabase = await createClient();
  let q = supabase
    .from("service_setlist")
    .select(
      "*, song:songs(id, title, artist, lyrics_slides), hymn:harpa_hymns(title_pt), creator:profiles!service_setlist_created_by_fkey(full_name)",
    )
    .eq("service_date", serviceDate)
    .order("order_index");
  if (scheduleId) q = q.or(`service_schedule_id.eq.${scheduleId},service_schedule_id.is.null`);
  const [itemsRes, songsRes, hymnsRes] = await Promise.all([
    q,
    canSend ? supabase.from("songs").select("id, title, artist").order("title").limit(2000) : Promise.resolve({ data: [] }),
    canSend ? supabase.from("harpa_hymns").select("number, title_pt") : Promise.resolve({ data: [] }),
  ]);
  if (itemsRes.error) return <p className="text-sm text-destructive">Não foi possível carregar (código: {itemsRes.error.code}).</p>;

  const items = (itemsRes.data ?? []) as SetlistView[];
  const groups: { department: string; name: string; logo: string | null; items: SetlistView[] }[] = [];
  for (const it of items) {
    let g = groups.find((x) => x.department === it.department);
    if (!g) {
      const d = getDepartment(it.department);
      g = { department: it.department, name: d?.name ?? it.department, logo: d?.logo ?? null, items: [] };
      groups.push(g);
    }
    g.items.push(it);
  }
  const hymns: Record<number, string> = {};
  for (const h of (hymnsRes.data ?? []) as { number: number; title_pt: string }[]) hymns[h.number] = h.title_pt;
  const shareText = buildSetlistText(
    serviceLabel,
    groups.map((g) => ({ department: g.name, items: g.items })),
    CHURCH_HASHTAGS,
  );

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <h2 className="text-sm font-bold text-primary">Escolha o culto</h2>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {services.map((o) => {
            const active = o.date === serviceDate && o.schedule.id === scheduleId;
            return (
              <Link
                key={o.key}
                href={`/app/louvores?data=${o.date}&culto=${o.schedule.id}`}
                scroll={false}
                className={cn(
                  "shrink-0 rounded-xl border-2 px-3 py-2 text-left",
                  active ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
                )}
              >
                <span className="block text-[11px] font-semibold capitalize opacity-80">{shortDate(o.date)}</span>
                <span className="block text-xs font-bold whitespace-nowrap">{o.schedule.name}</span>
              </Link>
            );
          })}
        </div>
        <form action="/app/louvores" className="flex items-center gap-2 text-sm">
          <label htmlFor="outra-data" className="shrink-0 text-muted-foreground">Outra data:</label>
          <input
            id="outra-data"
            type="date"
            name="data"
            min={isMedia ? undefined : today}
            defaultValue={chosen ? "" : serviceDate}
            className="h-9 flex-1 rounded-lg border bg-white px-2"
          />
          <Button type="submit" size="sm" variant="outline">Ver</Button>
        </form>
      </section>

      <div className="rounded-2xl bg-white/90 p-4 shadow-sm">
        <p className="text-xs text-muted-foreground first-letter:uppercase">{formatLongDate(serviceDate)}</p>
        <p className="font-display text-lg font-extrabold text-primary uppercase">{chosen?.schedule.name ?? "Louvores do dia"}</p>
        {chosen && <p className="text-sm text-muted-foreground">às {chosen.schedule.start_time.slice(0, 5)}</p>}
      </div>

      {canSend && (
        <SetlistForm
          serviceDate={serviceDate}
          scheduleId={scheduleId}
          serviceLabel={serviceLabel}
          songs={(songsRes.data ?? []) as SongOption[]}
          hymns={hymns}
          myDepartments={me.departments ?? []}
        />
      )}

      {groups.length === 0 ? (
        <p className="rounded-2xl bg-white/80 p-5 text-center text-sm text-muted-foreground">
          Nenhum louvor enviado para este culto ainda.
        </p>
      ) : (
        <>
          {groups.map((g) => (
            <section key={g.department} className="space-y-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-primary">
                {/* eslint-disable-next-line @next/next/no-img-element -- logo local */}
                <img src={g.logo ?? "/brand/brasao.png"} alt="" className="size-7 rounded-full border bg-white object-cover" />
                {g.name}
                <span className="text-xs font-normal text-muted-foreground">· {g.items.length}</span>
              </h2>
              <ol className="space-y-2">
                {g.items.map((it, i) => (
                  <SetlistItemCard key={it.id} item={it} position={i + 1} canManage={isMedia || it.created_by === me.id} />
                ))}
              </ol>
            </section>
          ))}
          <Button asChild variant="outline" className="w-full">
            <a href={whatsappUrl(shareText)} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon /> Mandar a lista no WhatsApp
            </a>
          </Button>
        </>
      )}

      <Button asChild variant="ghost" className="w-full">
        <Link href="/app/louvores/acervo">
          <BookOpenText /> Acervo de letras da igreja
        </Link>
      </Button>
    </div>
  );
}

export default function LouvoresPage({ searchParams }: PageProps<"/app/louvores">) {
  return (
    <div>
      <h1 className="mb-3 font-display text-xl font-extrabold text-primary uppercase">Louvores</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
        <Louvores searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
