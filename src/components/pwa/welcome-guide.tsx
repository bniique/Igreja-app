"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Sparkles,
  Bell,
  BellRing,
  BookOpen,
  CalendarDays,
  Check,
  CirclePlus,
  EllipsisVertical,
  Megaphone,
  MessagesSquare,
  Share,
  SquarePlus,
} from "lucide-react";

import { Brasao } from "@/components/app/brand";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { isIos, isStandalone, usePush } from "./use-push";

const SEEN_KEY = "boas-vindas-v1";
const ACCESS_KEY = "acessos-vistos-v1";
const OPEN_EVENT = "abrir-guia";

export type Extra = { href: string; label: string };

/** Uma frase do que cada acesso extra permite fazer (mostrada quando o acesso é liberado). */
const HINTS: Record<string, string> = {
  "/app/recepcao": "Cadastrar visitantes na porta da igreja.",
  "/app/pulpito": "Ver os visitantes e os avisos para ler no culto.",
  "/app/louvores": "Os louvores de cada culto, enviados pelos departamentos.",
  "/app/briefing": "Pedir artes, fotos, vídeos e avisos para a mídia, e marcar horário com ela.",
  "/app/midia": "Pedidos, avisos e programação da mídia.",
  "/app/convertidos": "Cadastro e acompanhamento dos novos convertidos.",
  "/projecao/controle": "Comandar o telão no computador da projeção.",
  "/app/admin/usuarios": "Dar e tirar acessos das pessoas.",
};

function readSeenAccess(): string[] | null {
  try {
    const v = JSON.parse(localStorage.getItem(ACCESS_KEY) ?? "null");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : null;
  } catch {
    return null;
  }
}

function saveSeenAccess(extras: Extra[]) {
  localStorage.setItem(ACCESS_KEY, JSON.stringify(extras.map((e) => e.href)));
}

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
type Device = "instalado" | "iphone" | "android" | "computador";

function detectDevice(): Device {
  if (isStandalone()) return "instalado";
  if (isIos()) return "iphone";
  if (/android/i.test(navigator.userAgent)) return "android";
  return "computador";
}

/** Botão discreto na tela inicial para rever o guia. */
export function OpenGuideButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      className="mx-auto mt-6 block text-sm text-primary underline underline-offset-4"
    >
      Como usar o app
    </button>
  );
}

/**
 * Boas-vindas no primeiro acesso (uma vez por aparelho): o que o app faz, como instalar na
 * tela de início e como ativar as notificações. Pode ser aberto de novo por "Como usar o app".
 */
export function WelcomeGuide({ name, extras, roleNames }: { name: string; extras: Extra[]; roleNames: string[] }) {
  const [open, setOpen] = useState(false);
  const [newAccess, setNewAccess] = useState<Extra[]>([]);
  const [step, setStep] = useState(0);
  const [device, setDevice] = useState<Device>("computador");
  const [installEvent, setInstallEvent] = useState<InstallPrompt | null>(null);
  const push = usePush();

  useEffect(() => {
    // Lê o aparelho e o "já viu" só no navegador (no servidor não existem).
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza com o navegador ao montar
    setDevice(detectDevice());
    if (!localStorage.getItem(SEEN_KEY)) {
      setOpen(true);
    } else {
      // Já viu o guia: se o admin liberou um acesso novo depois disso, avisa só o que é novo.
      // (Quem já usava o app antes desta checagem existir não recebe aviso dos acessos que já tinha.)
      const seen = readSeenAccess();
      const fresh = seen ? extras.filter((e) => !seen.includes(e.href)) : [];
      if (fresh.length > 0) setNewAccess(fresh);
      else saveSeenAccess(extras);
    }
    const reopen = () => {
      setStep(0);
      setOpen(true);
    };
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallPrompt);
    };
    window.addEventListener(OPEN_EVENT, reopen);
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => {
      window.removeEventListener(OPEN_EVENT, reopen);
      window.removeEventListener("beforeinstallprompt", onPrompt);
    };
    // Só ao abrir a tela inicial: `extras` vem do servidor e não muda enquanto ela está aberta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const blocking = open || newAccess.length > 0;
  useEffect(() => {
    if (!blocking) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
    };
  }, [blocking]);

  if (!open && newAccess.length > 0) {
    return (
      <NewAccess
        name={name}
        items={newAccess}
        roleNames={roleNames}
        onClose={() => {
          saveSeenAccess(extras);
          setNewAccess([]);
        }}
      />
    );
  }
  if (!open) return null;

  function finish() {
    localStorage.setItem(SEEN_KEY, "1");
    saveSeenAccess(extras);
    setNewAccess([]);
    setOpen(false);
  }

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    setInstallEvent(null);
    if (outcome === "accepted") setDevice("instalado");
  }

  const steps = [
    <StepWelcome key="0" name={name} extras={extras} />,
    <StepInstall key="1" device={device} canPrompt={!!installEvent} onInstall={install} />,
    <StepNotify key="2" push={push} device={device} />,
  ];
  const last = step === steps.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guia-titulo"
      className="fixed inset-0 z-50 flex flex-col bg-marble"
    >
      <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col overflow-y-auto px-5 pt-[calc(1.5rem+env(safe-area-inset-top))]">
        {steps[step]}
      </div>
      <div className="mx-auto w-full max-w-md px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="mb-4 flex justify-center gap-2" aria-label={`Passo ${step + 1} de ${steps.length}`}>
          {steps.map((_, i) => (
            <span
              key={i}
              className={cn("h-2 rounded-full transition-all", i === step ? "w-6 bg-primary" : "w-2 bg-primary/25")}
            />
          ))}
        </div>
        <div className="flex gap-2">
          {step > 0 ? (
            <Button variant="outline" size="lg" className="flex-1" onClick={() => setStep(step - 1)}>
              Voltar
            </Button>
          ) : (
            <Button variant="ghost" size="lg" className="flex-1" onClick={finish}>
              Pular
            </Button>
          )}
          <Button size="lg" className="flex-1" onClick={() => (last ? finish() : setStep(step + 1))}>
            {last ? "Começar" : "Próximo"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Title({ children }: { children: React.ReactNode }) {
  return (
    <h2 id="guia-titulo" className="font-display text-2xl font-extrabold text-primary uppercase">
      {children}
    </h2>
  );
}

function Feature({ icon: Icon, title, text }: { icon: typeof Bell; title: string; text: string }) {
  return (
    <li className="flex flex-col gap-1.5 rounded-xl bg-white/85 p-3 shadow-sm">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4.5" aria-hidden />
      </span>
      <b className="text-sm leading-tight font-semibold">{title}</b>
      <span className="text-xs leading-snug text-muted-foreground">{text}</span>
    </li>
  );
}

/** Aviso de acesso novo (ex.: o admin colocou a pessoa como líder depois do primeiro acesso). */
function NewAccess({
  name,
  items,
  roleNames,
  onClose,
}: {
  name: string;
  items: Extra[];
  roleNames: string[];
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guia-titulo"
      className="fixed inset-0 z-50 flex flex-col bg-marble"
    >
      <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col overflow-y-auto px-5 pt-[calc(1.5rem+env(safe-area-inset-top))]">
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-3 pt-2 text-center">
            <span className="flex size-20 items-center justify-center rounded-3xl bg-brand-gold text-white shadow-md">
              <Sparkles className="size-10" aria-hidden />
            </span>
            <Title>Novo acesso liberado!</Title>
            <p className="text-sm text-muted-foreground">
              {name ? `${name}, agora` : "Agora"} você tem novas áreas no app
              {roleNames.length > 0 ? (
                <>
                  {" "}
                  como <b>{roleNames.join(", ")}</b>
                </>
              ) : null}
              . Elas já aparecem na tela inicial:
            </p>
          </div>
          <ul className="space-y-2">
            {items.map((m) => (
              <li key={m.href}>
                <Link
                  href={m.href}
                  onClick={onClose}
                  className="flex min-w-0 items-center gap-3 rounded-xl bg-white/85 p-3 shadow-sm"
                >
                  <span className="min-w-0 flex-1">
                    <b className="block text-sm font-semibold">{m.label}</b>
                    {HINTS[m.href] && <span className="block text-xs text-muted-foreground">{HINTS[m.href]}</span>}
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md space-y-2 px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <Button size="lg" className="w-full" onClick={onClose}>
          Entendi
        </Button>
        <Button size="lg" variant="outline" className="w-full" asChild>
          <Link href="/app/ajuda" onClick={onClose}>
            Ver o passo a passo
          </Link>
        </Button>
      </div>
    </div>
  );
}

function StepWelcome({ name, extras }: { name: string; extras: Extra[] }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="flex size-18 items-center justify-center rounded-full bg-white p-1.5 shadow-md">
          <Brasao size={60} priority />
        </span>
        <Title>Bem-vindo(a){name ? `, ${name}` : ""}!</Title>
        <p className="text-sm text-muted-foreground">
          Este é o app da <b>AD Belém Jardim Monte Alegre</b>. Tudo da igreja, num lugar só.
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-2">
        <Feature icon={Megaphone} title="Mural e festividades" text="Avisos e cartazes, com envio no WhatsApp." />
        <Feature icon={CalendarDays} title="Programação" text="Cultos e eventos do mês no calendário." />
        <Feature icon={BookOpen} title="Bíblia e Harpa" text="Abra o versículo ou o hino pelo número." />
        <Feature icon={MessagesSquare} title="Fale com a Secretaria" text="Dúvidas e pedidos, com resposta no app." />
      </ul>
      {extras.length > 0 && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
          <b className="mb-2 block text-primary">Você também tem acesso a:</b>
          <ul className="flex flex-wrap gap-1.5">
            {extras.map((e) => (
              <li key={e.href} className="rounded-full bg-white px-2.5 py-1 text-xs font-medium shadow-sm">
                {e.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Instruction({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-xl bg-white/85 p-3 text-sm shadow-sm">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
        {n}
      </span>
      <span>{children}</span>
    </li>
  );
}

function Done({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
      <Check className="size-6 shrink-0 text-emerald-600" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

function StepInstall({ device, canPrompt, onInstall }: { device: Device; canPrompt: boolean; onInstall: () => void }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-3 pt-2 text-center">
        <span className="flex size-20 items-center justify-center rounded-3xl bg-primary text-primary-foreground shadow-md">
          <SquarePlus className="size-10" aria-hidden />
        </span>
        <Title>Coloque na tela de início</Title>
        <p className="text-sm text-muted-foreground">
          Assim o app abre igual aos outros, pelo ícone, e pode receber notificações. Não precisa baixar na loja.
        </p>
      </div>
      {device === "instalado" && <Done>Tudo certo: o app já está na sua tela de início.</Done>}
      {device === "iphone" && (
        <ol className="space-y-2">
          <Instruction n={1}>
            Abra este app no <b>Safari</b> e toque em <b>Compartilhar</b>{" "}
            <Share className="inline size-4 align-text-bottom text-primary" aria-label="(ícone de compartilhar)" />.
          </Instruction>
          <Instruction n={2}>
            Role e toque em <b>Adicionar à Tela de Início</b>{" "}
            <SquarePlus className="inline size-4 align-text-bottom text-primary" aria-hidden />.
          </Instruction>
          <Instruction n={3}>
            Toque em <b>Adicionar</b> e depois abra o app pelo <b>ícone da igreja</b>.
          </Instruction>
        </ol>
      )}
      {device === "android" &&
        (canPrompt ? (
          <Button size="lg" className="w-full" onClick={onInstall}>
            <CirclePlus /> Instalar o app
          </Button>
        ) : (
          <ol className="space-y-2">
            <Instruction n={1}>
              No Chrome, toque no menu{" "}
              <EllipsisVertical className="inline size-4 align-text-bottom text-primary" aria-label="(três pontinhos)" /> no
              canto de cima.
            </Instruction>
            <Instruction n={2}>
              Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.
            </Instruction>
            <Instruction n={3}>
              Confirme e depois abra o app pelo <b>ícone da igreja</b>.
            </Instruction>
          </ol>
        ))}
      {device === "computador" &&
        (canPrompt ? (
          <Button size="lg" className="w-full" onClick={onInstall}>
            <CirclePlus /> Instalar o app neste computador
          </Button>
        ) : (
          <p className="rounded-xl bg-white/85 p-4 text-sm text-muted-foreground shadow-sm">
            No celular é melhor: abra este mesmo endereço no celular para instalar. No computador, você pode usar direto
            pelo navegador.
          </p>
        ))}
    </div>
  );
}

function StepNotify({ push, device }: { push: ReturnType<typeof usePush>; device: Device }) {
  const { state, error, pending, enable } = push;
  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-3 pt-2 text-center">
        <span className="flex size-20 items-center justify-center rounded-3xl bg-brand-gold text-white shadow-md">
          <BellRing className="size-10" aria-hidden />
        </span>
        <Title>Ative as notificações</Title>
        <p className="text-sm text-muted-foreground">
          Você fica sabendo na hora: festividade nova, lembrete na véspera e a resposta da secretaria. Mesmo com o app
          fechado.
        </p>
      </div>
      {state === "carregando" && <p className="text-center text-sm text-muted-foreground">Verificando…</p>}
      {state === "desligado" && (
        <Button size="lg" className="w-full" onClick={enable} disabled={pending}>
          <Bell /> {pending ? "Ativando…" : "Ativar notificações"}
        </Button>
      )}
      {state === "ligado" && <Done>Pronto! As notificações estão ativadas neste celular.</Done>}
      {state === "instalar" && (
        <p className="rounded-xl bg-white/85 p-4 text-sm shadow-sm">
          {device === "iphone" ? "No iPhone, as notificações só funcionam com o app instalado. " : ""}
          Depois de colocar o app na tela de início (passo anterior) e abrir pelo ícone, ele vai perguntar se você quer
          ativar.
        </p>
      )}
      {state === "bloqueado" && (
        <p className="rounded-xl bg-white/85 p-4 text-sm shadow-sm">
          As notificações estão bloqueadas neste celular. Para liberar, vá nos <b>Ajustes</b> do celular →{" "}
          <b>Notificações</b> → <b>AD Belém</b>.
        </p>
      )}
      {(state === "sem-suporte" || state === "nao-configurado") && (
        <p className="rounded-xl bg-white/85 p-4 text-sm text-muted-foreground shadow-sm">
          Neste aparelho as notificações não estão disponíveis. Você pode usar o app normalmente.
        </p>
      )}
      {error && <p className="text-center text-sm text-destructive">{error}</p>}
    </div>
  );
}
