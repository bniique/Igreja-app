"use server";

import { z } from "zod";

import { hasAnyRole, hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Visitor } from "@/types/database";

import { visitorSchema, type ActionResult, type VisitorInput } from "./schema";

export async function createVisitor(input: VisitorInput): Promise<ActionResult> {
  const me = await getCurrentProfile();
  if (!me || !hasRole(me.roles, "reception")) {
    return { ok: false, error: "Somente a recepção pode cadastrar visitantes." };
  }

  const parsed = visitorSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, error: "Confira os campos destacados.", fieldErrors };
  }

  const v = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.from("visitors").insert({
    names: v.names,
    // só envia quando preenchido (compatível com bancos sem a coluna ainda)
    ...(v.children ? { children: v.children } : {}),
    has_congregation: v.hasCongregation,
    congregation_name: v.hasCongregation ? v.congregationName : null,
    is_invited: v.isInvited,
    invited_by: v.isInvited ? v.invitedBy : null,
    city: v.city,
  }).select().single<Visitor>();

  if (error) {
    console.error("Falha ao cadastrar visitante", error);
    return { ok: false, error: `Não foi possível salvar (código: ${error.code}).` };
  }
  return { ok: true, visitor: data };
}

const idSchema = z.uuid();

export async function setVisitorPresented(id: string, presented: boolean): Promise<ActionResult> {
  const me = await getCurrentProfile();
  if (!me || !hasAnyRole(me.roles, ["reception", "leader", "projection", "pastor"])) {
    return { ok: false, error: "Sem permissão." };
  }
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success || typeof presented !== "boolean") return { ok: false, error: "Dados inválidos." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("visitors")
    .update({ presented, presented_at: presented ? new Date().toISOString() : null })
    .eq("id", parsedId.data);
  if (error) {
    console.error("Falha ao marcar visitante", error);
    return { ok: false, error: `Não foi possível salvar (código: ${error.code}).` };
  }
  return { ok: true };
}

export async function deleteVisitor(id: string): Promise<ActionResult> {
  const me = await getCurrentProfile();
  if (!me || !hasRole(me.roles, "reception")) return { ok: false, error: "Sem permissão." };
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Dados inválidos." };

  const supabase = await createClient();
  const { error } = await supabase.from("visitors").delete().eq("id", parsedId.data);
  if (error) {
    console.error("Falha ao excluir visitante", error);
    return { ok: false, error: `Não foi possível excluir (código: ${error.code}).` };
  }
  return { ok: true };
}
