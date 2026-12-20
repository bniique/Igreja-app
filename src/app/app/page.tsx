import { Suspense } from "react";
import Link from "next/link";
import {
  BookMarked,
  BookOpen,
  ChevronRight,
  ExternalLink,
  Church,
  GraduationCap,
  Clapperboard,
  HeartHandshake,
  Images,
  Megaphone,
  MessagesSquare,
  Mic,
  Monitor,
  Music,
  Palette,
  UserPlus,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import { firstName } from "@/lib/names";
import { departmentNames } from "@/lib/departments";
import { InviteButton } from "@/components/pwa/invite-button";
import { PushToggle } from "@/components/pwa/push-toggle";
import { OpenGuideButton, WelcomeGuide } from "@/components/pwa/welcome-guide";
import { Badge } from "@/components/ui/badge";
import { conflictsFor } from "@/lib/agenda";
import { APP_MODULES, canSeeEverything, hasAnyRole, ROLE_LABELS } from "@/lib/auth/roles";
import { requireProfile } from "@/lib/auth/session";
import { churchToday } from "@/lib/dates";
import { loadOccurrences } from "@/lib/services-data";
import { BEHANCE_URL } from "@/lib/share";
import { createClient } from "@/lib/supabase/server";
import type { CalendarEvent } from "@/types/database";

export const metadata = { title: "Início" };

const ICONS: Record<(typeof APP_MODULES)[number]["href"], LucideIcon> = {
  "/app/mural": Megaphone,
  "/app/cultos": Church,
  "/app/galeria": Images,
  "/app/secretaria": MessagesSquare,
  "/app/biblia": BookOpen,
  "/app/harpa": BookMarked,
  "/app/ebd": GraduationCap,
  "/app/recepcao": UserPlus,
  "/app/pulpito": Mic,
  "/app/louvores": Music,
  "/app/briefing": Palette,
  "/app/midia": Clapperboard,
  "/projecao/controle": Monitor,
  "/app/admin/usuarios": UsersRound,
  "/app/convertidos": HeartHandshake,
};

/** Quantos eventos futuros têm choque de dia/turno (alerta para mídia e pastor). */
async function agendaClashes() {
  const today = churchToday();
  const supabase = await createClient();
  const { data } = await supabase.from("calendar_events").select("*").gte("event_date", today).neq("status", "rejected").limit(300);
  const events = (data ?? []) as CalendarEvent[];
  if (events.length === 0) return 0;
  const last = events.reduce((m, e) => (e.event_date > m ? e.event_date : m), today);
  const services = await loadOccurrences(today, last);
  const occ = services.ok ? services.occurrences : [];
  return events.filter((e) => conflictsFor(e, events, occ).length > 0).length;
}

async function pendingMuralRequests() {
  const supabase = await createClient();
  const { count } = await supabase.from("mural_requests").select("id", { count: "exact", head: true }).eq("status", "pending");
  return count ?? 0;
}

async function openSecretaryMessages() {
  const supabase = await createClient();
  const { count } = await supabase.from("secretary_messages").select("id", { count: "exact", head: true }).eq("status", "open");
  return count ?? 0;
}

async function newConvertsCount() {
  const supabase = await createClient();
  const { count } = await supabase.from("new_converts").select("id", { count: "exact", head: true }).eq("status", "new");
  return count ?? 0;
}

async function newMediaRequests() {
  const supabase = await createClient();
  const { count } = await supabase.from("media_requests").select("id", { count: "exact", head: true }).eq("status", "briefing");
  return count ?? 0;
}

async function pendingAdminRequests() {
  const supabase = await createClient();
  const { count } = await supabase.from("admin_requests").select("id", { count: "exact", head: true }).eq("status", "pending");
  return count ?? 0;
}

async function Modules({ searchParams }: { searchParams: PageProps<"/app">["searchParams"] }) {
  const [profile, params] = await Promise.all([requireProfile(), searchParams]);
  const modules = APP_MODULES.filter((m) => hasAnyRole(profile.roles, m.roles));
  const media = hasAnyRole(profile.roles, ["media"]);
  const office = hasAnyRole(profile.roles, ["office"]);
  const [clashes, openMessages, newConverts, pendingAvisos, newBriefings, pendingRequests] = await Promise.all([
    canSeeEverything(profile.roles) || media ? agendaClashes() : 0,
    office ? openSecretaryMessages() : 0,
    office ? newConvertsCount() : 0,
    media ? pendingMuralRequests() : 0,
    media ? newMediaRequests() : 0,
    office ? pendingAdminRequests() : 0,
  ]);

  return (
    <>
      <section className="mb-6">
        <h1 className="font-display text-xl font-extrabold text-primary uppercase">Olá, {firstName(profile.full_name) || "bem-vindo(a)"}!</h1>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {profile.roles.map((role) => (
            <Badge key={role} variant="secondary">
              {ROLE_LABELS[role]}
            </Badge>
          ))}
          {departmentNames(profile.departments, profile.department).map((name) => (
            <Badge key={name} variant="outline">
              {name}
            </Badge>
          ))}
        </div>
      </section>

      <WelcomeGuide
        name={firstName(profile.full_name)}
        extras={modules.filter((m) => m.roles.length > 0).map((m) => ({ href: m.href, label: m.label }))}
        roleNames={profile.roles.filter((r) => r !== "member").map((r) => ROLE_LABELS[r].replace(/ \(.*\)$/, ""))}
      />
      <PushToggle />

      {params.acesso === "negado" && (
        <p role="alert" className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          Você não tem acesso a essa área. Fale com a administração se precisar.
        </p>
      )}

      <nav aria-label="Módulos" className="grid gap-2">
        {modules.map((m) => {
          const Icon = ICONS[m.href];
          const badges: string[] = [];
          if (m.href === "/app/secretaria" && openMessages > 0) badges.push(`${openMessages} ${openMessages === 1 ? "mensagem" : "mensagens"}`);
          if (m.href === "/app/secretaria" && pendingRequests > 0)
            badges.push(`${pendingRequests} ${pendingRequests === 1 ? "solicitação" : "solicitações"}`);
          if (m.href === "/app/convertidos" && newConverts > 0) badges.push(`${newConverts} ${newConverts === 1 ? "novo" : "novos"}`);
          if (m.href === "/app/midia" && newBriefings > 0)
            badges.push(`${newBriefings} ${newBriefings === 1 ? "pedido novo" : "pedidos novos"}`);
          if (m.href === "/app/midia" && pendingAvisos > 0)
            badges.push(`${pendingAvisos} ${pendingAvisos === 1 ? "aviso p/ postar" : "avisos p/ postar"}`);
          if (m.href === "/app/cultos" && clashes > 0) badges.push(`⚠️ ${clashes} ${clashes === 1 ? "choque" : "choques"}`);
          const className =
            "flex min-w-0 items-center gap-3 rounded-xl border border-white/70 bg-white/85 p-4 shadow-sm backdrop-blur transition-colors hover:bg-secondary active:bg-secondary";
          const content = (
            <>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 font-medium">{m.label}</span>
              {badges.length > 0 && (
                <span className="flex max-w-[45%] flex-col items-end gap-1">
                  {badges.map((b) => (
                    <Badge key={b} variant="warning" className="h-auto whitespace-normal text-right">
                      {b}
                    </Badge>
                  ))}
                </span>
              )}
              {m.href === "/app/galeria" ? (
                <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              ) : (
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              )}
            </>
          );
          // Galeria abre direto o Behance da mídia
          return m.href === "/app/galeria" ? (
            <a key={m.href} href={BEHANCE_URL} target="_blank" rel="noopener noreferrer" className={className}>
              {content}
            </a>
          ) : (
            <Link key={m.href} href={m.href} className={className}>
              {content}
            </Link>
          );
        })}
      </nav>
      <InviteButton />
      <OpenGuideButton />
      <Link href="/app/ajuda" className="mx-auto mt-3 block w-fit text-sm text-primary underline underline-offset-4">
        Passo a passo das suas funções
      </Link>
      <Link href="/privacidade" className="mx-auto mt-3 block w-fit text-xs text-muted-foreground underline underline-offset-4">
        Política de Privacidade
      </Link>
    </>
  );
}

function ModulesSkeleton() {
  return (
    <div className="grid gap-2" aria-busy>
      <div className="mb-4 h-8 w-48 animate-pulse rounded bg-muted" />
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-[74px] animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  );
}

export default function AppHome(props: PageProps<"/app">) {
  return (
    <Suspense fallback={<ModulesSkeleton />}>
      <Modules searchParams={props.searchParams} />
    </Suspense>
  );
}
