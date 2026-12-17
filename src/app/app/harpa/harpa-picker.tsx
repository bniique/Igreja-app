"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HARPA_ANDROID_URL, HARPA_IOS_URL, HARPA_TOTAL } from "@/lib/harpa";
import { cn } from "@/lib/utils";

export function HarpaPicker() {
  const [value, setValue] = useState("");
  const n = Number(value);
  const valid = Number.isInteger(n) && n >= 1 && n <= HARPA_TOTAL;
  const [copied, setCopied] = useState(false);

  /** Copia o número para a pessoa só colar na busca do app da Harpa. */
  function copyNumber() {
    if (!valid) return;
    navigator.clipboard?.writeText(String(n)).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-xl bg-white/80 p-3">
        <Label htmlFor="hino">Número do hino</Label>
        <Input
          id="hino"
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder={`1 a ${HARPA_TOTAL}`}
          value={value}
          onChange={(e) => {
            setValue(e.target.value.replace(/\D/g, "").slice(0, 3));
            setCopied(false);
          }}
        />
        {value && !valid && <p className="text-xs text-destructive">A Harpa vai do 1 ao {HARPA_TOTAL}.</p>}
        {valid && (
          <p className="font-display text-2xl uppercase text-primary">Hino nº {n}</p>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {valid
            ? copied
              ? `Número ${n} copiado! No app da Harpa, toque na busca e cole.`
              : `Ao tocar, o número ${n} é copiado. No app da Harpa, é só colar na busca.`
            : "Abra o app da Harpa Cristã:"}
        </p>
        <a
          href={HARPA_IOS_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={copyNumber}
          className={cn(buttonVariants({ size: "lg" }), "h-auto min-h-12 w-full whitespace-normal py-3 text-center")}
        >
          iPhone — Harpa Cristã Com Áudios (grátis) <ExternalLink aria-hidden />
        </a>
        <a
          href={HARPA_ANDROID_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={copyNumber}
          className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 w-full whitespace-normal py-3 text-center")}
        >
          Android — Play Store <ExternalLink aria-hidden />
        </a>
      </div>
    </div>
  );
}
