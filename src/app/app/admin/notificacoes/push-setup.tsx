"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Copy, KeyRound, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { sendTestPush, setupPush } from "@/lib/push/actions";
import { PUSH_TOKEN_PREFIX } from "@/lib/push/shared";

function toB64Url(bytes: ArrayBuffer | Uint8Array) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return btoa(String.fromCharCode(...arr)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sha256Hex(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Gera o par de chaves VAPID aqui no navegador: a pública vai para o banco; a privada só aparece na tela. */
async function generateKeys() {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const publicKey = toB64Url(await crypto.subtle.exportKey("raw", pair.publicKey));
  const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  const privateKey = jwk.d!;
  const tokenHash = await sha256Hex(await sha256Hex(PUSH_TOKEN_PREFIX + privateKey));
  return { publicKey, privateKey, tokenHash };
}

export function PushSetup({ hasKey, server }: { hasKey: boolean; server: "sem-chave" | "chave-diferente" | "ok" }) {
  const router = useRouter();
  const [privateKey, setPrivateKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [tested, setTested] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const working = hasKey && server === "ok";

  function generate() {
    if (hasKey && !confirm("Gerar chaves novas desliga as notificações de todos os celulares (cada pessoa ativa de novo). Continuar?")) return;
    setError(null);
    start(async () => {
      const k = await generateKeys();
      const r = await setupPush({ publicKey: k.publicKey, tokenHash: k.tokenHash });
      if (!r.ok) return setError(r.error);
      setPrivateKey(k.privateKey);
      router.refresh();
    });
  }

  async function copy() {
    if (!privateKey) return;
    await navigator.clipboard.writeText(privateKey);
    setCopied(true);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-sm">
        {working ? (
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-hidden />
        ) : (
          <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
        )}
        <div className="text-sm">
          {working && (
            <>
              <p className="font-medium">Notificações funcionando.</p>
              <button
                type="button"
                disabled={pending}
                className="mt-1 text-xs text-primary underline"
                onClick={() =>
                  start(async () => {
                    const r = await sendTestPush();
                    setTested(r.ok ? "Teste enviado para os seus celulares com notificação ativada." : r.error);
                  })
                }
              >
                Enviar teste para mim
              </button>
              {tested && <p className="mt-1 text-xs text-muted-foreground">{tested}</p>}
            </>
          )}
          {!hasKey && <p className="font-medium">Ainda não configurado.</p>}
          {hasKey && server === "sem-chave" && (
            <>
              <p className="font-medium">Falta colar a chave na Vercel (passo 2).</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Se a Vercel já tem a chave, falta o Redeploy. Se você não copiou a chave, toque em &quot;Gerar chaves
                novas&quot;.
              </p>
            </>
          )}
          {hasKey && server === "chave-diferente" && (
            <p className="font-medium">A chave da Vercel não é a mesma daqui. Gere de novo e cole a nova na Vercel.</p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            Depois de funcionando, cada pessoa toca em &quot;Ativar notificações&quot; na tela inicial do app.
          </p>
        </div>
      </div>

      {!privateKey && (
        <Button onClick={generate} disabled={pending} variant={working ? "outline" : "default"} className="w-full">
          <KeyRound /> {pending ? "Gerando…" : hasKey ? "Gerar chaves novas" : "1. Gerar chaves"}
        </Button>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}

      {privateKey && (
        <div className="space-y-3 rounded-2xl border-2 border-primary bg-white p-4 text-sm shadow-sm">
          <p className="font-semibold">2. Cole esta chave na Vercel</p>
          <p className="text-xs text-muted-foreground">
            É secreta: não mande para ninguém nem cole em conversa. Ela só aparece agora.
          </p>
          <code className="block rounded bg-muted p-2 text-xs break-all">{privateKey}</code>
          <Button onClick={copy} size="sm" variant="outline">
            <Copy /> {copied ? "Copiada!" : "Copiar chave"}
          </Button>
          <ol className="list-decimal space-y-1 pl-5 text-xs">
            <li>Abra vercel.com → projeto <b>igreja-app</b> → <b>Settings</b> → <b>Environment Variables</b>.</li>
            <li>
              Em <b>Key</b> escreva <code>VAPID_PRIVATE_KEY</code>; em <b>Value</b> cole a chave; marque Production. Salve.
            </li>
            <li>
              Vá em <b>Deployments</b>, no último toque nos três pontinhos → <b>Redeploy</b>.
            </li>
            <li>Volte nesta tela: deve aparecer &quot;Notificações funcionando&quot;.</li>
          </ol>
        </div>
      )}
    </div>
  );
}
