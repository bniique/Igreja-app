"use client";

import { useEffect, useState, useTransition } from "react";
import QRCode from "qrcode";
import { Ban, Check, Copy, QrCode, Share2, X } from "lucide-react";

import { WhatsAppIcon } from "@/components/app/whatsapp-icon";
import { Button } from "@/components/ui/button";
import { getPulpitLink, revokePulpitLink } from "@/app/app/pulpito/link-actions";

/**
 * Botão "Compartilhar com o púlpito": mostra QR Code + link do culto de hoje.
 * Quem abrir o link vê só os visitantes deste culto (sem login) até a meia-noite.
 */
export function ShareWithPulpit() {
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState<{ token: string; expiresAt: string } | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  const url = link ? `${window.location.origin}/visitantes/${link.token}` : null;

  useEffect(() => {
    if (!url) return;
    let active = true;
    QRCode.toDataURL(url, { width: 480, margin: 1, color: { dark: "#003a88", light: "#ffffff" } }).then(
      (data) => active && setQr(data),
    );
    return () => {
      active = false;
    };
  }, [url]);

  function load() {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await getPulpitLink();
      if (result.ok) setLink({ token: result.token, expiresAt: result.expiresAt });
      else setError(result.error);
    });
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && !link) load();
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copie o link:", url);
    }
  }

  function revoke() {
    if (!link) return;
    if (!window.confirm("Cancelar este link? Quem já abriu perde o acesso na hora.")) return;
    startTransition(async () => {
      const result = await revokePulpitLink(link.token);
      if (!result.ok) {
        setError(result.error ?? "Não foi possível cancelar.");
        return;
      }
      setLink(null);
      setQr(null);
      setNotice("Link cancelado. Gere um novo quando precisar.");
    });
  }

  const whatsapp = url
    ? `https://wa.me/?text=${encodeURIComponent(
        `Lista de visitantes do culto de hoje (AD Belém JMA). Válida só até meia-noite:\n${url}`,
      )}`
    : "#";

  return (
    <div className="flex flex-col gap-3">
      <Button
        type="button"
        variant={open ? "secondary" : "outline"}
        onClick={toggle}
        className="self-start border-primary/30 bg-white/90"
        aria-expanded={open}
      >
        {open ? <X /> : <QrCode />}
        {open ? "Fechar" : "Compartilhar com o púlpito"}
      </Button>

      {open && (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/70 bg-white/95 p-5 text-center shadow-sm">
          <p className="text-sm text-muted-foreground">
            Quem for ler os visitantes aponta a câmera do celular para o QR Code. Não precisa de conta.
            <br />
            <strong className="text-foreground">Vale só para o culto de hoje, até meia-noite.</strong>
          </p>

          {pending && !link && <div className="size-60 animate-pulse rounded-xl bg-muted" aria-busy />}

          {link && (
            <>
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element -- QR gerado no navegador (data URL)
                <img src={qr} alt="QR Code da lista de visitantes" width={240} height={240} className="rounded-xl" />
              ) : (
                <div className="size-60 animate-pulse rounded-xl bg-muted" />
              )}
              <div className="grid w-full grid-cols-2 gap-2">
                <Button type="button" variant="outline" onClick={copy}>
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Copiado!" : "Copiar link"}
                </Button>
                <Button asChild className="bg-[#1fa855] text-white hover:bg-[#1a9049]">
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                    <WhatsAppIcon /> WhatsApp
                  </a>
                </Button>
              </div>
              {"share" in navigator && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => navigator.share({ title: "Visitantes de hoje", url: url! }).catch(() => {})}
                >
                  <Share2 /> Outras opções de envio
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={revoke}
                disabled={pending}
                className="text-destructive hover:text-destructive"
              >
                <Ban /> Cancelar link
              </Button>
            </>
          )}

          {notice && (
            <div className="flex flex-col items-center gap-2">
              <p className="text-sm text-muted-foreground">{notice}</p>
              <Button type="button" onClick={load} disabled={pending}>
                <QrCode /> Gerar novo link
              </Button>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
