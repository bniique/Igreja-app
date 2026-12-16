"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, X } from "lucide-react";

import { RequestCard, type RequestView } from "@/components/briefing/request-card";
import { Button } from "@/components/ui/button";

import { BriefingForm } from "./briefing-form";

export function LeaderBriefing(props: { requests: RequestView[]; minNormalDate: string; today: string; myDepartments: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(props.requests.length === 0);
  const [sent, setSent] = useState(false);
  const active = props.requests.filter((r) => r.status !== "delivered");
  const done = props.requests.filter((r) => r.status === "delivered");

  return (
    <div className="space-y-5">
      {sent && (
        <p className="flex items-center gap-2 rounded-xl bg-primary/10 p-3 text-sm text-primary">
          <Check className="size-4" /> Pedido enviado! A mídia já pode ver.
        </p>
      )}
      <Button size="lg" variant={open ? "outline" : "default"} className="w-full" onClick={() => { setOpen(!open); setSent(false); }}>
        {open ? <><X /> Fechar formulário</> : <><Plus /> Novo pedido para a mídia</>}
      </Button>
      {open && (
        <BriefingForm
          {...props}
          onDone={() => {
            setOpen(false);
            setSent(true);
            router.refresh();
          }}
        />
      )}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-primary">Meus pedidos em andamento ({active.length})</h2>
        {active.length === 0 ? (
          <p className="rounded-2xl bg-white/80 p-5 text-center text-sm text-muted-foreground">Nenhum pedido em andamento.</p>
        ) : (
          active.map((r) => <RequestCard key={r.id} request={r} mode="leader" />)
        )}
      </section>
      {done.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-primary">Entregues</h2>
          {done.map((r) => <RequestCard key={r.id} request={r} mode="leader" />)}
        </section>
      )}
    </div>
  );
}
