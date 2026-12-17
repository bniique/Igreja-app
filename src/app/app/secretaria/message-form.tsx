"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatPhone } from "@/lib/converts";
import { SECRETARY_TOPICS } from "@/lib/secretary";
import { cn } from "@/lib/utils";

import { sendSecretaryMessage } from "./actions";

export function MessageForm({ defaultName, defaultPhone, startOpen }: { defaultName: string; defaultPhone: string; startOpen: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(startOpen);
  const [sent, setSent] = useState(false);
  const [fullName, setFullName] = useState(defaultName);
  const [phone, setPhone] = useState(defaultPhone ? formatPhone(defaultPhone) : "");
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const r = await sendSecretaryMessage({ fullName, phone, topic: topic as never, message });
      if (r.ok) {
        setTopic("");
        setMessage("");
        setErrors({});
        setOpen(false);
        setSent(true);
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
          <Check className="size-4 shrink-0" /> Mensagem enviada! A secretaria responde por aqui ou pelo seu telefone.
        </p>
      )}
      <Button size="lg" variant={open ? "outline" : "default"} className="w-full" onClick={() => { setOpen(!open); setSent(false); }}>
        {open ? <><X /> Fechar</> : <><Plus /> Nova mensagem</>}
      </Button>
      {open && (
        <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-4 shadow-sm">
          <div className="space-y-1.5">
            <Label htmlFor="sc-nome">Seu nome *</Label>
            <Input id="sc-nome" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" maxLength={120} />
            {errors.fullName && <p className="text-sm text-destructive">{errors.fullName}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sc-tel">Telefone / WhatsApp *</Label>
            <Input id="sc-tel" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(11) 98765-4321" />
            {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Assunto</Label>
            <div className="flex flex-wrap gap-2">
              {SECRETARY_TOPICS.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={topic === t}
                  onClick={() => setTopic(t)}
                  className={cn(
                    "rounded-full border-2 px-3 py-1.5 text-xs font-semibold",
                    topic === t ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
            {errors.topic && <p className="text-sm text-destructive">{errors.topic}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sc-msg">Mensagem</Label>
            <Textarea id="sc-msg" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Escreva sua dúvida ou pedido…" />
            {errors.message && <p className="text-sm text-destructive">{errors.message}</p>}
          </div>
          {formError && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Enviando…" : "Enviar para a secretaria"}
          </Button>
        </form>
      )}
    </div>
  );
}
