import "server-only";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type { AppRole, Profile } from "@/types/database";

import { hasAnyRole } from "./roles";

/** Perfil do usuário logado (ou null). */
export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return null;

  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, roles, department, created_at")
    .eq("id", userId)
    .single<Profile>();
  return data;
}

/** Exige login e, opcionalmente, uma das roles informadas. */
export async function requireProfile(roles: readonly AppRole[] = []): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (!hasAnyRole(profile.roles, roles)) redirect("/app?acesso=negado");
  return profile;
}
