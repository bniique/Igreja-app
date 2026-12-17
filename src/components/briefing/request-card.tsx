"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { AlertTriangle, Check, ExternalLink, FileUp, Megaphone, RotateCcw, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cancelBriefing, reviewPreview } from "@/app/app/briefing/actions";
import { attachPreview, deleteRequest, deliverRequest, moveRequest } from "@/app/app/midia/actions";
import { FORMAT_LABELS, STATUS_LABELS, STATUS_ORDER } from "@/lib/briefing";
import { formatLongDate } from "@/lib/dates";
import { getDepartment } from "@/lib/departments";
import { formatEventTime } from "@/lib/share";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { MediaRequest } from "@/types/database";

export type RequestView = MediaRequest & { requester?: { full_name: string } | null; previewSignedUrl?: string | null };

function Steps({ status }: { status: MediaRequest["status"] }) {
  const idx = STATUS_ORDER.indexOf(status);
  return (
    <ol className="mt-3 grid grid-cols-4 gap-1">
      {STATUS_ORDER.map((s, i) => (
        <li key={s} className="text-center">
          <span className={cn("block h-1.5 rounded-full", i <= idx ? "bg-primary" : "bg-secondary")} />
          <span className={cn("mt-1 block text-[10px] font-semibold", i === idx ? "text-primary" : "text-muted-foreground")}>
            {STATUS_LABELS[s]}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Preview({ url, path }: { url: string; path: string }) {
  const ext = path.split(".").pop()?.toLowerCase();
  if (ext === "mp4") return <video src={url} controls className="w-full rounded-lg bg-black" />;
  if (ext === "pdf")
    return (
      <Button asChild variant="outline" className="w-full">
        <a href={url} target="_blank" rel="noopener">
          <ExternalLink /> Abrir prévia (PDF)
        </a>
      </Button>
    );
  return (
    <a href={url} target="_blank" rel="noopener">
      {/* eslint-disable-next-line @next/next/no-img-element -- prévia privada (link assinado) */}
      <img src={url} alt="Prévia" className="mx-auto max-h-96 rounded-lg object-contain" />
    </a>
  );
}

export function RequestCard({ request: r, mode }: { request: RequestView; mode: "leader" | "media" | "viewer" }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [askingChanges, setAskingChanges] = useState(false);
  const [delivering, setDelivering] = useState(false);
  const [finalUrl, setFinalUrl] = useState(r.final_url ?? "");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dept = getDepartment(r.department);
  const idx = STATUS_ORDER.indexOf(r.status);

  function run(action: () => Promise<{ ok: boolean; error?: string }>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setError(null);
    startTransition(async () => {
      const res = await action();
      if (!res.ok) setError(res.error ?? "Erro.");
      else {
        setAskingChanges(false);
        setDelivering(false);
      }
    });
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) return setError("Arquivo maior que 50 MB.");
    const ext = (file.name.split(".").pop() ?? "").toLowerCase();
    if (!["jpg", "jpeg", "png", "webp", "mp4", "pdf"].includes(ext)) return setError("Envie imagem (JPG/PNG/WEBP), vídeo MP4 ou PDF.");
    setUploading(true);
    setError(null);
    try {
      const path = `${r.id}/${crypto.randomUUID()}.${ext === "jpeg" ? "jpg" : ext}`;
      const { error: upErr } = await createClient().storage.from("media-previews").upload(path, file, { contentType: file.type });
      if (upErr) throw upErr;
      run(() => attachPreview(r.id, path));
    } catch (err) {
      console.error(err);
      setError("Não foi possível enviar o arquivo.");
    } finally {
      setUploading(false);
    }
  }

  const busy = pending || uploading;

  return (
    <article className="rounded-2xl border bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-1.5">
        {mode !== "leader" && <Badge variant="secondary">{STATUS_LABELS[r.status]}</Badge>}
        <Badge variant="outline">{r.kind === "evento" ? "Evento" : "Festividade"}</Badge>
        {r.publish_on_mural !== false && <Badge variant="outline">Vai pro mural</Badge>}
        {r.read_on_pulpit && <Badge variant="outline">Ler no púlpito</Badge>}
        {r.is_urgent && (
          <Badge variant="warning" className="gap-1">
            <AlertTriangle /> Urgente
          </Badge>
        )}
        {r.status === "approval" && r.leader_approved_at && <Badge className="gap-1"><Check /> Líder aprovou</Badge>}
      </div>

      <div className="mt-2 flex items-start gap-2">
        {dept && (
          // eslint-disable-next-line @next/next/no-img-element -- logo local
          <img src={dept.logo} alt="" className="size-9 shrink-0 rounded-full border bg-white object-cover" />
        )}
        <div className="min-w-0">
          <h3 className="font-display text-base leading-tight font-extrabold text-primary uppercase">{r.event_name}</h3>
          <p className="text-xs font-semibold text-muted-foreground">
            {dept?.name ?? r.department}
            {r.requester?.full_name ? ` · ${r.requester.full_name}` : ""}
          </p>
        </div>
      </div>

      <p className="mt-2 text-sm first-letter:uppercase">
        {formatLongDate(r.event_date)} · {formatEventTime(r.event_time)}
      </p>
      <dl className="mt-2 space-y-1 text-sm">
        {r.location && <div><dt className="inline font-semibold">Local: </dt><dd className="inline">{r.location}</dd></div>}
        {r.theme && <div><dt className="inline font-semibold">Tema: </dt><dd className="inline">{r.theme}</dd></div>}
        {r.verse && <div><dt className="inline font-semibold">Versículo: </dt><dd className="inline">{r.verse}</dd></div>}
        {r.confirmed_names && <div><dt className="inline font-semibold">Confirmados: </dt><dd className="inline whitespace-pre-line">{r.confirmed_names}</dd></div>}
        {r.notes && <div><dt className="inline font-semibold">Observações: </dt><dd className="inline whitespace-pre-line">{r.notes}</dd></div>}
        {r.is_urgent && r.urgency_reason && <div><dt className="inline font-semibold">Por que ficou em cima da hora: </dt><dd className="inline">{r.urgency_reason}</dd></div>}
      </dl>
      <div className="mt-2 flex flex-wrap gap-1">
        {r.formats.map((f) => (
          <Badge key={f} variant="outline">{FORMAT_LABELS[f]}</Badge>
        ))}
      </div>

      {mode === "leader" && <Steps status={r.status} />}

      {r.leader_feedback && (
        <p className="mt-3 rounded-lg bg-warning/15 p-2 text-sm">
          <b>{r.leader_approved_at ? "Comentário do líder:" : "Ajustes pedidos pelo líder:"}</b> {r.leader_feedback}
        </p>
      )}

      {r.preview_url && r.previewSignedUrl && r.status !== "delivered" && (
        <div className="mt-3 space-y-2">
          <p className="text-sm font-semibold">Prévia</p>
          <Preview url={r.previewSignedUrl} path={r.preview_url} />
        </div>
      )}

      {r.status === "delivered" && r.final_url && (
        <Button asChild className="mt-3 w-full">
          <a href={r.final_url} target="_blank" rel="noopener">
            <ExternalLink /> Abrir material final
          </a>
        </Button>
      )}

      {/* ---------- Ações do líder ---------- */}
      {mode === "leader" && r.status === "approval" && !r.leader_approved_at && (
        <div className="mt-3 space-y-2 border-t pt-3">
          {!askingChanges ? (
            <div className="grid grid-cols-2 gap-2">
              <Button disabled={pending} onClick={() => run(() => reviewPreview(r.id, true, ""))}>
                <Check /> Aprovar
              </Button>
              <Button variant="outline" disabled={pending} onClick={() => setAskingChanges(true)}>
                Pedir ajustes
              </Button>
            </div>
          ) : (
            <>
              <Textarea rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="O que precisa mudar?" maxLength={1000} />
              <div className="grid grid-cols-2 gap-2">
                <Button variant="ghost" disabled={pending} onClick={() => setAskingChanges(false)}>Voltar</Button>
                <Button disabled={pending} onClick={() => run(() => reviewPreview(r.id, false, feedback))}>Enviar ajustes</Button>
              </div>
            </>
          )}
        </div>
      )}
      {mode === "leader" && r.status === "briefing" && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 w-full text-destructive"
          disabled={pending}
          onClick={() => run(() => cancelBriefing(r.id), "Cancelar este pedido?")}
        >
          <Trash2 /> Cancelar pedido
        </Button>
      )}

      {/* ---------- Ações da mídia ---------- */}
      {mode === "media" && (
        <div className="mt-3 space-y-2 border-t pt-3">
          {r.status === "briefing" && (
            <Button className="w-full" disabled={busy} onClick={() => run(() => moveRequest(r.id, "in_progress"))}>
              Iniciar produção
            </Button>
          )}
          {(r.status === "in_progress" || r.status === "approval") && (
            <Button variant={r.status === "approval" ? "outline" : "default"} className="w-full" disabled={busy} onClick={() => fileRef.current?.click()}>
              <FileUp /> {uploading ? "Enviando…" : r.preview_url ? "Enviar nova prévia" : "Enviar prévia para o líder"}
            </Button>
          )}
          <input ref={fileRef} type="file" accept="image/*,video/mp4,application/pdf" className="hidden" onChange={onPick} />
          {r.status !== "delivered" && r.status !== "briefing" && !delivering && (
            <Button variant={r.leader_approved_at ? "default" : "outline"} className="w-full" disabled={busy} onClick={() => setDelivering(true)}>
              <Check /> Marcar como entregue
            </Button>
          )}
          {delivering && (
            <div className="space-y-2 rounded-lg bg-secondary/60 p-2">
              <Input type="url" inputMode="url" value={finalUrl} onChange={(e) => setFinalUrl(e.target.value)} placeholder="Link do material final (Drive) — https://" />
              <div className="grid grid-cols-2 gap-2">
                <Button variant="ghost" size="sm" onClick={() => setDelivering(false)}>Voltar</Button>
                <Button size="sm" disabled={busy} onClick={() => run(() => deliverRequest(r.id, finalUrl))}>Entregar</Button>
              </div>
            </div>
          )}
          {(r.publish_on_mural !== false || r.read_on_pulpit) && (
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href={`/app/mural/novo?briefing=${r.id}`}>
                <Megaphone /> {r.publish_on_mural !== false ? "Publicar no mural" : "Mandar pro púlpito"}
              </Link>
            </Button>
          )}
          <div className="flex gap-2">
            {idx > 0 && (
              <Button variant="ghost" size="sm" className="flex-1" disabled={busy} onClick={() => run(() => moveRequest(r.id, STATUS_ORDER[idx - 1]))}>
                <RotateCcw /> Voltar para {STATUS_LABELS[STATUS_ORDER[idx - 1]]}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 text-destructive"
              disabled={busy}
              onClick={() => run(() => deleteRequest(r.id), `Excluir o pedido "${r.event_name}"?`)}
            >
              <Trash2 /> Excluir
            </Button>
          </div>
        </div>
      )}
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </article>
  );
}
