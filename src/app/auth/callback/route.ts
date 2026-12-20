import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

/** Volta do "Entrar com Google": troca o código pela sessão e abre o app. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/app";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
    console.error("Falha na volta do Google", { code: error.code, status: error.status, message: error.message });
  } else {
    console.error("Volta do Google sem código", { error: searchParams.get("error_description") ?? searchParams.get("error") });
  }
  return NextResponse.redirect(new URL("/login?erro=google", request.url));
}
