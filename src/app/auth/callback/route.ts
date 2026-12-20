import { NextResponse, type NextRequest } from "next/server";

import { notifyNewMember } from "@/lib/push/new-member";
import { createClient } from "@/lib/supabase/server";

/** Volta do "Entrar com Google": troca o código pela sessão e abre o app. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/app";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Conta criada agora pelo Google: avisa o admin.
      const u = data.user;
      if (u && Date.now() - new Date(u.created_at).getTime() < 2 * 60_000) {
        await notifyNewMember(u.id, (u.user_metadata?.full_name ?? u.user_metadata?.name) as string | undefined);
      }
      return NextResponse.redirect(new URL(next, request.url));
    }
    console.error("Falha na volta do Google", { code: error.code, status: error.status, message: error.message });
  } else {
    console.error("Volta do Google sem código", { error: searchParams.get("error_description") ?? searchParams.get("error") });
  }
  return NextResponse.redirect(new URL("/login?erro=google", request.url));
}
