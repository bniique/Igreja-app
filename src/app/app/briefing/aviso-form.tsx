"use client";

import { useState, useTransition } from "react";
import { ImagePlus, X } from "lucide-react";

import { createMuralRequest, discardAvisoImage } from "@/app/app/avisos/actions";
import { DepartmentPicker, departmentValue } from "@/components/app/department-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { uploadPoster } from "@/lib/upload-image";

import { Check, Field } from "./briefing-form";

/** Aviso simples: a mídia revisa e publica no mural e/ou manda para o púlpito. */
export function AvisoForm({ myDepartments, onDone }: { myDepartments: string[]; onDone: () => void }) {
  const [department, setDepartment] = useState(myDepartments[0] ?? "");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [showOnMural, setShowOnMural] = useState(true);
  const [readOnPulpit, setReadOnPulpit] = useState(false);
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

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const r = await createMuralRequest({
        title,
        details,
        eventDate,
        eventTime,
        imageUrl: imageUrl ?? "",
        department: departmentValue(department),
        showOnMural,
        readOnPulpit,
      });
      if (r.ok) onDone();
      else {
        setFormError(r.error);
        setErrors(r.fieldErrors ?? {});
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-4 shadow-sm">
      <p className="rounded-lg bg-secondary p-3 text-xs text-muted-foreground">
        Aviso rápido (sem arte nova): a mídia revisa e publica. Não precisa de antecedência.
      </p>
      <Field label="Departamento (opcional)">
        <DepartmentPicker value={department} onChange={setDepartment} preferred={myDepartments} />
      </Field>
      <Field label="Título" error={errors.title}>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Reunião de pais da UNADIKIDS" maxLength={120} />
      </Field>
      <Field label="Texto do aviso" error={errors.details}>
        <Textarea rows={5} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="O que a igreja precisa saber…" />
      </Field>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <Field label="Data (opcional)" error={errors.eventDate}>
          <Input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
        </Field>
        <Field label="Horário">
          <Input type="time" className="w-28" value={eventTime} onChange={(e) => setEventTime(e.target.value)} />
        </Field>
      </div>
      <div className="space-y-2">
        <Label>Onde o aviso vai aparecer?</Label>
        <Check checked={showOnMural} onChange={setShowOnMural}>No mural do app</Check>
        <Check checked={readOnPulpit} onChange={setReadOnPulpit}>Lido no púlpito</Check>
        {errors.showOnMural && <p className="text-sm text-destructive">{errors.showOnMural}</p>}
      </div>
      <Field label="Imagem (opcional)" hint="A mídia pode usar a imagem ou fazer uma arte nova.">
        {imageUrl ? (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- prévia */}
            <img src={imageUrl} alt="" className="size-20 rounded-lg border object-cover" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                void discardAvisoImage(imageUrl);
                setImageUrl(null);
              }}
            >
              <X /> Tirar
            </Button>
          </div>
        ) : (
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed p-4 text-sm font-semibold text-primary">
            <ImagePlus className="size-4" /> {uploading ? "Enviando…" : "Anexar foto ou arte"}
            <input type="file" accept="image/*" className="sr-only" onChange={onPick} disabled={uploading} />
          </label>
        )}
      </Field>
      {formError && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending || uploading}>
        {pending ? "Enviando…" : "Enviar para a mídia"}
      </Button>
    </form>
  );
}
