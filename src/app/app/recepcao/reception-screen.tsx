"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { Baby, CheckCircle2, Church, HeartHandshake, MapPin, UserRound, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VisitorsLive } from "@/components/visitors/visitors-live";
import { cn } from "@/lib/utils";
import type { Visitor } from "@/types/database";

import { createVisitor } from "./actions";
import type { VisitorInput } from "./schema";

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

function Choice({
  selected,
  onClick,
  icon: Icon,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  icon: typeof Church;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "flex h-14 items-center justify-center gap-2 rounded-xl border-2 px-3 text-sm font-semibold transition-colors",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input bg-white text-foreground active:bg-secondary",
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {children}
    </button>
  );
}

type FieldErrors = Partial<Record<keyof VisitorInput, string>>;

export function ReceptionScreen({
  initialVisitors,
  congregations: initialCongregations,
  serviceDate,
}: {
  initialVisitors: Visitor[];
  congregations: string[];
  serviceDate: string;
}) {
  const namesRef = useRef<HTMLInputElement>(null);
  const [names, setNames] = useState("");
  const [hasCongregation, setHasCongregation] = useState<boolean | null>(null);
  const [congregation, setCongregation] = useState("");
  const [isInvited, setIsInvited] = useState<boolean | null>(null);
  const [invitedBy, setInvitedBy] = useState("");
  const [children, setChildren] = useState("");
  const [showChildren, setShowChildren] = useState(false);
  const [city, setCity] = useState("");
  const [showCity, setShowCity] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [congregations, setCongregations] = useState(initialCongregations);
  const [added, setAdded] = useState<Visitor[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const visitors = useMemo(() => [...initialVisitors, ...added], [initialVisitors, added]);

  const suggestions = useMemo(() => {
    const q = normalize(congregation);
    if (!q) return congregations.slice(0, 6);
    return congregations
      .filter((c) => normalize(c).includes(q) && normalize(c) !== q)
      .slice(0, 6);
  }, [congregation, congregations]);

  function clearError(...keys: (keyof VisitorInput)[]) {
    setErrors((prev) => {
      if (!keys.some((k) => prev[k])) return prev;
      const next = { ...prev };
      for (const k of keys) delete next[k];
      return next;
    });
    setFormError(null);
  }

  function reset() {
    setNames("");
    setHasCongregation(null);
    setCongregation("");
    setIsInvited(null);
    setInvitedBy("");
    setChildren("");
    setShowChildren(false);
    setCity("");
    setShowCity(false);
    setErrors({});
    setFormError(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setSuccess(null);

    const local: FieldErrors = {};
    if (names.trim().length < 2) local.names = "Informe o nome do visitante (ou da família).";
    if (hasCongregation === null) local.hasCongregation = "Escolha uma opção.";
    else if (hasCongregation && !congregation.trim()) local.congregationName = "Informe a congregação.";
    if (isInvited === null) local.isInvited = "Escolha uma opção.";
    else if (isInvited && !invitedBy.trim()) local.invitedBy = "Informe quem convidou.";
    setErrors(local);
    if (Object.keys(local).length > 0) return;

    const payload: VisitorInput = {
      names,
      children: children || undefined,
      hasCongregation: hasCongregation!,
      congregationName: hasCongregation ? congregation : undefined,
      isInvited: isInvited!,
      invitedBy: isInvited ? invitedBy : undefined,
      city: city || undefined,
    };

    startTransition(async () => {
      const result = await createVisitor(payload);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.error);
        return;
      }
      if (result.visitor) setAdded((prev) => [...prev, result.visitor!]);
      if (hasCongregation && congregation.trim()) {
        const name = congregation.trim();
        setCongregations((prev) =>
          prev.some((c) => normalize(c) === normalize(name)) ? prev : [...prev, name].sort((a, b) => a.localeCompare(b, "pt-BR")),
        );
      }
      setSuccess(`${names.trim()} cadastrado(s)!`);
      reset();
      namesRef.current?.focus();
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <form
        onSubmit={submit}
        noValidate
        className="flex flex-col gap-5 rounded-2xl border border-white/70 bg-white/90 p-4 shadow-sm backdrop-blur"
      >
        {success && (
          <p role="status" className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden /> {success}
          </p>
        )}

        <div className="grid gap-2">
          <Label htmlFor="names" className="text-base">
            Nome(s) do visitante
          </Label>
          <Input
            ref={namesRef}
            id="names"
            value={names}
            onChange={(e) => {
              setNames(e.target.value);
              clearError("names");
            }}
            placeholder="Ex.: Carlos e Ana"
            autoCapitalize="words"
            autoComplete="off"
            enterKeyHint="next"
            className="h-12 text-base"
            aria-invalid={Boolean(errors.names)}
          />
          {errors.names && <p className="text-sm text-destructive">{errors.names}</p>}
          {showChildren ? (
            <div className="mt-1 grid gap-2">
              <Label htmlFor="children" className="text-sm text-muted-foreground">
                Filhos (opcional)
              </Label>
              <Input
                id="children"
                value={children}
                onChange={(e) => {
                  setChildren(e.target.value);
                  clearError("children");
                }}
                placeholder="Ex.: Pedro e Lucas"
                autoCapitalize="words"
                autoComplete="off"
                autoFocus
                className="h-12 text-base"
                aria-invalid={Boolean(errors.children)}
              />
              {errors.children && <p className="text-sm text-destructive">{errors.children}</p>}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowChildren(true)}
              className="flex items-center gap-1.5 self-start text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              <Baby className="size-4" aria-hidden /> + Veio com filhos
            </button>
          )}
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-2 text-base font-medium">Congregação</legend>
          <div className="grid grid-cols-2 gap-2">
            <Choice selected={hasCongregation === true} onClick={() => {
                setHasCongregation(true);
                clearError("hasCongregation");
              }} icon={Church}>
              Tem congregação
            </Choice>
            <Choice selected={hasCongregation === false} onClick={() => {
                setHasCongregation(false);
                clearError("hasCongregation", "congregationName");
              }} icon={X}>
              Sem congregação
            </Choice>
          </div>
          {errors.hasCongregation && <p className="text-sm text-destructive">{errors.hasCongregation}</p>}
          {hasCongregation && (
            <div className="relative mt-1 grid gap-2">
              <Input
                value={congregation}
                onChange={(e) => {
                  setCongregation(e.target.value);
                  setShowSuggestions(true);
                  clearError("congregationName");
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                placeholder="Nome da igreja / congregação"
                aria-label="Nome da congregação"
                autoCapitalize="words"
                autoComplete="off"
                autoFocus
                className="h-12 text-base"
                aria-invalid={Boolean(errors.congregationName)}
              />
              {showSuggestions && suggestions.length > 0 && (
                <ul className="flex flex-wrap gap-2" aria-label="Congregações já cadastradas">
                  {suggestions.map((c) => (
                    <li key={c}>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setCongregation(c);
                          setShowSuggestions(false);
                          clearError("congregationName");
                        }}
                        className="rounded-full border border-primary/30 bg-secondary px-3 py-1.5 text-sm text-secondary-foreground"
                      >
                        {c}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {errors.congregationName && <p className="text-sm text-destructive">{errors.congregationName}</p>}
            </div>
          )}
        </fieldset>

        <fieldset className="grid gap-2">
          <legend className="mb-2 text-base font-medium">Como chegou</legend>
          <div className="grid grid-cols-2 gap-2">
            <Choice selected={isInvited === true} onClick={() => {
                setIsInvited(true);
                clearError("isInvited");
              }} icon={HeartHandshake}>
              Convidado por
            </Choice>
            <Choice selected={isInvited === false} onClick={() => {
                setIsInvited(false);
                clearError("isInvited", "invitedBy");
              }} icon={UserRound}>
              Veio sozinho(a)
            </Choice>
          </div>
          {errors.isInvited && <p className="text-sm text-destructive">{errors.isInvited}</p>}
          {isInvited && (
            <div className="mt-1 grid gap-2">
              <Input
                value={invitedBy}
                onChange={(e) => {
                  setInvitedBy(e.target.value);
                  clearError("invitedBy");
                }}
                placeholder="Nome do irmão / irmã que convidou"
                aria-label="Quem convidou"
                autoCapitalize="words"
                autoComplete="off"
                autoFocus
                className="h-12 text-base"
                aria-invalid={Boolean(errors.invitedBy)}
              />
              {errors.invitedBy && <p className="text-sm text-destructive">{errors.invitedBy}</p>}
            </div>
          )}
        </fieldset>

        {showCity ? (
          <div className="grid gap-2">
            <Label htmlFor="city" className="text-sm text-muted-foreground">
              Cidade (se for de fora)
            </Label>
            <Input
              id="city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ex.: Guarulhos"
              autoCapitalize="words"
              autoFocus
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowCity(true)}
            className="flex items-center gap-1.5 self-start text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            <MapPin className="size-3.5" aria-hidden /> É de outra cidade?
          </button>
        )}

        {formError && (
          <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {formError}
          </p>
        )}

        <Button type="submit" size="lg" disabled={pending} className="h-14 text-base">
          {pending ? "Salvando…" : "Cadastrar visitante"}
        </Button>
      </form>

      <VisitorsLive initial={visitors} serviceDate={serviceDate} mode="recepcao" canDelete />
    </div>
  );
}
