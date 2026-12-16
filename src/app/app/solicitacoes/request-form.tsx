"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, X } from "lucide-react";

import { DepartmentPicker, departmentValue } from "@/components/app/department-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { REQUEST_CATEGORIES } from "@/lib/admin-requests";
import { cn } from "@/lib/utils";

import { createRequest } from "./actions";

export function RequestForm({ myDepartments, today, startOpen }: { myDepartments: string[]; today: string; startOpen: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(startOpen);
  const [sent, setSent] = useState(false);
  const [department, setDepartment] = useState(myDepartments[0] ?? "");
  const [category, setCategory] = useState<string>("");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [requestedDate, setRequestedDate] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const r = await createRequest({
        department: departmentValue(department),
        category: category as never,
        title,
        details,
        requestedDate,
      });
      if (r.ok) {
        setTitle("");
        setDetails("");
        setRequestedDate("");
        setCategory("");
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
          <Check className="size-4" /> Solicitação enviada para a administração.
        </p>
      )}
      <Button size="lg" variant={open ? "outline" : "default"} className="w-full" onClick={() => { setOpen(!open); setSent(false); }}>
        {open ? <><X /> Fechar</> : <><Plus /> Nova solicitação</>}
      </Button>
      {open && (
        <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-4 shadow-sm">
          <div className="space-y-1.5">
            <Label>Departamento</Label>
            <DepartmentPicker value={department} onChange={setDepartment} preferred={myDepartments} />
            {errors.department && <p className="text-sm text-destructive">{errors.department}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Tipo</Label>
            <div className="flex flex-wrap gap-2">
              {REQUEST_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                  className={cn(
                    "rounded-full border-2 px-3 py-1.5 text-xs font-semibold",
                    category === c ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
            {errors.category && <p className="text-sm text-destructive">{errors.category}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Título</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Compra de 2 microfones" />
            {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Detalhes</Label>
            <Textarea rows={4} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="O que precisa, quanto, por quê…" />
            {errors.details && <p className="text-sm text-destructive">{errors.details}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Para quando? (opcional)</Label>
            <Input type="date" min={today} value={requestedDate} onChange={(e) => setRequestedDate(e.target.value)} />
            {errors.requestedDate && <p className="text-sm text-destructive">{errors.requestedDate}</p>}
          </div>
          {formError && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Enviando…" : "Enviar para a administração"}
          </Button>
        </form>
      )}
    </div>
  );
}
