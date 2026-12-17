"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, Trash2, Upload } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { resizeImage } from "@/lib/upload-image";
import { cn } from "@/lib/utils";
import type { BackgroundCategory, ProjectionBackground } from "@/types/database";

import { createFundo, deleteFundo, updateFundo } from "./actions";

const CATEGORIES: { value: BackgroundCategory; label: string }[] = [
  { value: "louvores", label: "Louvores" },
  { value: "harpa", label: "Harpa" },
  { value: "biblia", label: "Bíblia" },
  { value: "avisos", label: "Avisos" },
  { value: "visitantes", label: "Visitantes" },
];
const LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label])) as Record<BackgroundCategory, string>;
const MAX_VIDEO_MB = 30;

async function uploadBackground(file: File) {
  const supabase = createClient();
  const isVideo = file.type.startsWith("video/");
  if (isVideo && !["video/mp4", "video/webm"].includes(file.type)) throw new Error("Use vídeo MP4 ou WebM.");
  if (isVideo && file.size > MAX_VIDEO_MB * 1024 * 1024) throw new Error(`Vídeo até ${MAX_VIDEO_MB} MB.`);
  const blob = isVideo ? file : await resizeImage(file, 1920);
  const ext = isVideo ? (file.type === "video/webm" ? "webm" : "mp4") : "jpg";
  const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("backgrounds").upload(path, blob, {
    contentType: isVideo ? file.type : "image/jpeg",
    cacheControl: "31536000",
  });
  if (error) throw new Error("Falha ao enviar o arquivo.");
  return { url: supabase.storage.from("backgrounds").getPublicUrl(path).data.publicUrl, mediaType: isVideo ? ("video" as const) : ("image" as const) };
}

function Thumb({ url, video, overlay }: { url: string; video: boolean; overlay: number }) {
  return (
    <div className="relative aspect-video overflow-hidden rounded-lg bg-black">
      {video ? (
        <video src={url} muted loop autoPlay playsInline className="size-full object-cover" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="size-full object-cover" />
      )}
      <div className="absolute inset-0 bg-black" style={{ opacity: overlay }} />
      <p className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm font-bold text-white">
        Grandioso és Tu
      </p>
    </div>
  );
}

export function FundosManager({ items }: { items: ProjectionBackground[] }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<BackgroundCategory>("louvores");
  const [overlay, setOverlay] = useState(0.4);
  const [isDefault, setIsDefault] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function pick(f: File | null) {
    setFile(f);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(f ? URL.createObjectURL(f) : null);
    if (f && !title) setTitle(f.name.replace(/\.[^.]+$/, "").slice(0, 60));
  }

  function save() {
    if (!file) return setError("Escolha a imagem ou o vídeo.");
    setError(null);
    start(async () => {
      try {
        const up = await uploadBackground(file);
        const r = await createFundo({ title, category, mediaType: up.mediaType, url: up.url, overlay, isDefault });
        if (!r.ok) return setError(r.error);
        pick(null);
        setTitle("");
        setIsDefault(false);
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Falha ao enviar.");
      }
    });
  }

  function act(fn: () => Promise<{ ok: boolean; error?: string }>) {
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Não foi possível.");
      else router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Novo fundo</h2>
        <div className="space-y-2">
          <Label htmlFor="arquivo">Imagem ou vídeo (MP4 até {MAX_VIDEO_MB} MB)</Label>
          <Input id="arquivo" type="file" accept="image/*,video/mp4,video/webm" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
        </div>
        {preview && file && <Thumb url={preview} video={file.type.startsWith("video/")} overlay={overlay} />}
        <div className="space-y-2">
          <Label htmlFor="titulo">Nome</Label>
          <Input id="titulo" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Céu azul" maxLength={60} />
        </div>
        <div className="space-y-2">
          <Label>Categoria</Label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategory(c.value)}
                className={cn(
                  "rounded-full border px-3 py-1 text-sm",
                  category === c.value && "border-primary bg-primary text-primary-foreground",
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="escurecer">Escurecer o fundo: {Math.round(overlay * 100)}%</Label>
          <input
            id="escurecer"
            type="range"
            min={0}
            max={0.9}
            step={0.05}
            value={overlay}
            onChange={(e) => setOverlay(Number(e.target.value))}
            className="w-full accent-primary"
          />
          <p className="text-xs text-muted-foreground">Quanto mais escuro, mais fácil ler a letra por cima.</p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="size-4 accent-primary" />
          Usar como padrão de {LABEL[category]}
        </label>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button onClick={save} disabled={pending || !file} className="w-full">
          <Upload /> {pending ? "Enviando…" : "Salvar fundo"}
        </Button>
      </div>

      {CATEGORIES.map((c) => {
        const list = items.filter((i) => i.category === c.value);
        if (list.length === 0) return null;
        return (
          <section key={c.value} className="space-y-2">
            <h2 className="font-display text-sm uppercase">{c.label}</h2>
            {list.map((b) => (
              <div key={b.id} className={cn("space-y-2 rounded-2xl bg-white p-3 shadow-sm", !b.is_active && "opacity-60")}>
                <Thumb url={b.image_url} video={b.media_type === "video"} overlay={Number(b.overlay_opacity)} />
                <div className="flex flex-wrap items-center gap-2">
                  <p className="flex-1 font-medium">{b.title}</p>
                  {b.is_default && <Badge>Padrão</Badge>}
                  {!b.is_active && <Badge variant="secondary">Desativado</Badge>}
                </div>
                <label className="block text-xs text-muted-foreground">
                  Escurecer: {Math.round(Number(b.overlay_opacity) * 100)}%
                  <input
                    type="range"
                    min={0}
                    max={0.9}
                    step={0.05}
                    defaultValue={Number(b.overlay_opacity)}
                    onPointerUp={(e) => act(() => updateFundo({ id: b.id, overlay: Number((e.target as HTMLInputElement).value) }))}
                    onKeyUp={(e) => act(() => updateFundo({ id: b.id, overlay: Number((e.target as HTMLInputElement).value) }))}
                    className="w-full accent-primary"
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  {!b.is_default && (
                    <Button size="sm" variant="outline" disabled={pending} onClick={() => act(() => updateFundo({ id: b.id, isDefault: true }))}>
                      <Star /> Tornar padrão
                    </Button>
                  )}
                  <Button size="sm" variant="outline" disabled={pending} onClick={() => act(() => updateFundo({ id: b.id, isActive: !b.is_active }))}>
                    {b.is_active ? "Desativar" : "Ativar"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    disabled={pending}
                    onClick={() => confirm(`Excluir o fundo "${b.title}"?`) && act(() => deleteFundo(b.id))}
                  >
                    <Trash2 /> Excluir
                  </Button>
                </div>
              </div>
            ))}
          </section>
        );
      })}
      {items.length === 0 && <p className="text-sm text-muted-foreground">Nenhum fundo cadastrado ainda.</p>}
    </div>
  );
}
