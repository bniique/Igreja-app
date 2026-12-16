"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ImagePlus, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { uploadPoster } from "@/lib/upload-image";

import { createMuralRequest, discardAvisoImage } from "./actions";

export function AvisoForm({ startOpen }: { startOpen: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(startOpen);
  const [sent, setSent] = useState(false);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setFormError(null);
    try {
      const url = await uploadPoster(file, "avisos");
      if (imageUrl) void discardAvisoImage(imageUrl);
      setImageUrl(url);
    } catch (err) {
      console.error(err);
      setFormError("Não foi possível enviar a imagem. Tente de novo.");
    } finally {
      setUploading(false);
    }
  }

  function removeImage() {
    if (imageUrl) void discardAvisoImage(imageUrl);
    setImageUrl(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const r = await createMuralRequest({ title, details, eventDate, eventTime, imageUrl: imageUrl ?? "" });
      if (r.ok) {
        setTitle("");
        setDetails("");
        setEventDate("");
        setEventTime("");
        setImageUrl(null);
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
          <Check className="size-4" /> Pedido enviado. A mídia vai revisar e publicar no mural.
        </p>
      )}
      <Button size="lg" variant={open ? "outline" : "default"} className="w-full" onClick={() => { setOpen(!open); setSent(false); }}>
        {open ? <><X /> Fechar</> : <><Plus /> Novo aviso para o mural</>}
      </Button>
      {open && (
        <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-4 shadow-sm">
          <div className="space-y-1.5">
            <Label htmlFor="av-title">Título</Label>
            <Input id="av-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Assembleia geral de membros" maxLength={120} />
            {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="av-details">Texto do aviso</Label>
            <Textarea id="av-details" rows={5} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="O que a igreja precisa saber…" />
            {errors.details && <p className="text-sm text-destructive">{errors.details}</p>}
          </div>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="av-date">Data (opcional)</Label>
              <Input id="av-date" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="av-time">Horário</Label>
              <Input id="av-time" type="time" className="w-28" value={eventTime} onChange={(e) => setEventTime(e.target.value)} />
            </div>
          </div>
          {errors.eventDate && <p className="text-sm text-destructive">{errors.eventDate}</p>}
          <div className="space-y-1.5">
            <Label>Imagem (opcional)</Label>
            {imageUrl ? (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- prévia */}
                <img src={imageUrl} alt="" className="size-20 rounded-lg border object-cover" />
                <Button type="button" variant="ghost" size="sm" onClick={removeImage}><X /> Tirar</Button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed p-4 text-sm font-semibold text-primary">
                <ImagePlus className="size-4" /> {uploading ? "Enviando…" : "Anexar foto ou arte"}
                <input type="file" accept="image/*" className="sr-only" onChange={onPick} disabled={uploading} />
              </label>
            )}
            <p className="text-xs text-muted-foreground">A mídia pode usar a imagem ou fazer uma arte nova.</p>
          </div>
          {formError && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={pending || uploading}>
            {pending ? "Enviando…" : "Enviar para a mídia"}
          </Button>
        </form>
      )}
    </div>
  );
}
