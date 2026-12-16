import "server-only";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type { AppRole, Profile } from "@/types/database";

import { hasAnyRole } from "./roles";

type ProfileResult =
  | { status: "anon" }
  | { status: "ok"; profile: Profile }
  | { status: "error"; code: string };

/** Sessão + perfil, distinguindo "sem login" de "erro ao ler o perfil". */
export async function loadProfile(): Promise<ProfileResult> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return { status: "anon" };

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, roles, department, departments, church_title, created_at")
    .eq("id", userId)
    .maybeSingle<Profile>();

  if (error) {
    console.error("Falha ao ler o perfil", error);
    return { status: "error", code: error.code || "desconhecido" };
  }
  if (!data) return { status: "error", code: "perfil-inexistente" };
  return { status: "ok", profile: data };
}

/** Perfil do usuário logado (ou null). */
export async function getCurrentProfile(): Promise<Profile | null> {
  const result = await loadProfile();
  return result.status === "ok" ? result.profile : null;
}

/**
 * Exige login e, opcionalmente, uma das roles informadas.
 * Se o usuário está logado mas o perfil não pôde ser lido, mostra uma página de
 * erro (em vez de mandar para o login, o que criaria um ciclo de redirecionamento).
 */
export async function requireProfile(roles: readonly AppRole[] = []): Promise<Profile> {
  const result = await loadProfile();
  if (result.status === "anon") redirect("/login");
  if (result.status === "error") redirect(`/app/perfil-indisponivel?codigo=${encodeURIComponent(result.code)}`);
  if (!hasAnyRole(result.profile.roles, roles)) redirect("/app?acesso=negado");
  return result.profile;
}
