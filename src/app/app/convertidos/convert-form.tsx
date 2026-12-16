"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DECISION_LABELS } from "@/lib/converts";
import { cn } from "@/lib/utils";

import { createConvert } from "./actions";

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-xl border-2 px-3 py-3 text-sm font-semibold",
        active ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
      )}
    >
      {children}
    </button>
  );
}

export function ConvertForm({ today, startOpen, collapsible }: { today: string; startOpen: boolean; collapsible: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(startOpen);
  const [sent, setSent] = useState<string | null>(null);
  const [serviceDate, setServiceDate] = useState(today);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [decision, setDecision] = useState<"accepted" | "reconciled">("accepted");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState("");
  const [wantsVisit, setWantsVisit] = useState<boolean | null>(null);
  const [prayerRequest, setPrayerRequest] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const r = await createConvert({
        serviceDate,
        fullName,
        phone,
        decision,
        neighborhood,
        city,
        wantsVisit: wantsVisit === true,
        prayerRequest,
      });
      if (r.ok) {
        setSent(fullName.trim());
        setFullName("");
        setPhone("");
        setNeighborhood("");
        setCity("");
        setWantsVisit(null);
        setPrayerRequest("");
        setDecision("accepted");
        setErrors({});
        if (collapsible) setOpen(false);
        router.refresh();
      } else {
        setFormError(r.error);
        setErrors(r.fieldErrors ?? {});
      }
    });
  }

  return (
    <div className="space-y-3">
      {sent && (
        <p className="flex items-center gap-2 rounded-xl bg-primary/10 p-3 text-sm text-primary">
          <Check className="size-4 shrink-0" /> <span>{sent} cadastrado(a). Glória a Deus! 🙌</span>
        </p>
      )}
      {collapsible && (
        <Button size="lg" variant={open ? "outline" : "default"} className="w-full" onClick={() => { setOpen(!open); setSent(null); }}>
          {open ? <><X /> Fechar</> : <><Plus /> Cadastrar novo convertido</>}
        </Button>
      )}
      {open && (
        <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-4 shadow-sm">
          <div className="space-y-1.5">
            <Label htmlFor="cv-name">Nome completo</Label>
            <Input id="cv-name" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="off" maxLength={120} />
            {errors.fullName && <p className="text-sm text-destructive">{errors.fullName}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cv-phone">WhatsApp</Label>
            <Input id="cv-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(11) 98765-4321" />
            {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Decisão</Label>
            <div className="grid grid-cols-2 gap-2">
              {(["accepted", "reconciled"] as const).map((d) => (
                <Chip key={d} active={decision === d} onClick={() => setDecision(d)}>{DECISION_LABELS[d]}</Chip>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Quer receber uma visita?</Label>
            <div className="grid grid-cols-2 gap-2">
              <Chip active={wantsVisit === true} onClick={() => setWantsVisit(true)}>Sim</Chip>
              <Chip active={wantsVisit === false} onClick={() => setWantsVisit(false)}>Não agora</Chip>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="cv-bairro">Bairro</Label>
              <Input id="cv-bairro" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} maxLength={80} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cv-city">Cidade</Label>
              <Input id="cv-city" value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cv-prayer">Pedido de oração (opcional)</Label>
            <Textarea id="cv-prayer" rows={3} value={prayerRequest} onChange={(e) => setPrayerRequest(e.target.value)} maxLength={1000} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cv-date">Data do culto</Label>
            <Input id="cv-date" type="date" max={today} value={serviceDate} onChange={(e) => setServiceDate(e.target.value)} />
            {errors.serviceDate && <p className="text-sm text-destructive">{errors.serviceDate}</p>}
          </div>
          <p className="text-xs text-muted-foreground">
            Os dados ficam visíveis só para o administrativo da igreja e o pastor.
          </p>
          {formError && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Salvando…" : "Cadastrar"}
          </Button>
        </form>
      )}
    </div>
  );
}
