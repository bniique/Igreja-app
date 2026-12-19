"use client";

import { useState, useTransition } from "react";
import { Camera, Clock, Users, Video, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cancelBooking } from "@/app/app/briefing/booking-actions";
import { formatLongDate, formatTime } from "@/lib/dates";
import { getDepartment } from "@/lib/departments";
import { BOOKING_LABELS } from "@/lib/media-booking";
import type { BookingType, MediaBooking } from "@/types/database";

const ICONS: Record<BookingType, typeof Video> = { video: Video, photo: Camera, meeting: Users };

export type BookingView = MediaBooking & { requester?: { full_name: string } | null; localDate: string };

export function BookingCard({ booking: b, canCancel }: { booking: BookingView; canCancel: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const Icon = ICONS[b.booking_type];
  const dept = getDepartment(b.department);
  const cancelled = b.status === "cancelled";

  return (
    <article className="rounded-2xl border bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{BOOKING_LABELS[b.booking_type]}</p>
          <p className="text-xs text-muted-foreground">
            {dept?.name ?? b.department}
            {b.requester?.full_name ? ` · ${b.requester.full_name}` : ""}
          </p>
        </div>
        {cancelled && <Badge variant="destructive">Cancelado</Badge>}
      </div>
      <p className="mt-2 text-sm first-letter:uppercase">{formatLongDate(b.localDate)}</p>
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Clock className="size-3.5" aria-hidden /> {formatTime(b.starts_at)} – {formatTime(b.ends_at)}
      </p>
      <p className="mt-2 text-sm whitespace-pre-line">{b.purpose}</p>
      {canCancel && !cancelled && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 w-full text-destructive"
          disabled={pending}
          onClick={() => {
            if (!window.confirm("Cancelar este agendamento?")) return;
            setError(null);
            startTransition(async () => {
              const r = await cancelBooking(b.id);
              if (!r.ok) setError(r.error);
            });
          }}
        >
          <X /> Cancelar agendamento
        </Button>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </article>
  );
}
