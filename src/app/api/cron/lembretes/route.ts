import { NextResponse, type NextRequest } from "next/server";

import { sendDailyReminders } from "@/lib/push/reminders";

/**
 * Lembretes do dia (louvores que faltam, festividade amanhã, pedidos parados na mídia).
 * Chamado pela tarefa agendada da Vercel (vercel.json). Cada lembrete sai uma vez só por dia,
 * então chamar de novo não repete nada. Se a Vercel tiver CRON_SECRET, ele é exigido.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const result = await sendDailyReminders();
  return NextResponse.json(result, { status: result.ok ? 200 : 503 });
}
