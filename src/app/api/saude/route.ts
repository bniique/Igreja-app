import { NextResponse } from "next/server";

import { getSupabaseEnv } from "@/lib/supabase/env";

/**
 * Diagnóstico de conexão com o Supabase (não expõe segredos: a URL e a chave
 * publicável já são públicas; da chave mostramos só o prefixo e o tamanho).
 */
export async function GET() {
  const { url, key } = getSupabaseEnv();

  let conexao: { ok: boolean; status?: number; erro?: string } = { ok: false };
  try {
    const res = await fetch(new URL("/auth/v1/settings", url), {
      headers: { apikey: key },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    conexao = { ok: res.ok, status: res.status };
  } catch (error) {
    conexao = { ok: false, erro: error instanceof Error ? `${error.name}: ${error.message}` : String(error) };
  }

  return NextResponse.json({
    supabase: new URL(url).host,
    conexao,
  });
}
