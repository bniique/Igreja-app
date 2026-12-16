"use server";

import { revalidatePath } from "next/cache";

import { getCurrentProfile } from "@/lib/auth/session";
import { hasRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

import { updateAccessSchema, type AccessFormState } from "./schema";

export async function updateUserAccess(
  _prev: AccessFormState,
  formData: FormData,
): Promise<AccessFormState> {
  const me = await getCurrentProfile();
  if (!me || !hasRole(me.roles, "admin")) {
    return { error: "Apenas administradores podem alterar acessos." };
  }

  const parsed = updateAccessSchema.safeParse({
    userId: formData.get("userId"),
    roles: formData.getAll("roles"),
    departments: formData.getAll("departments"),
    department: formData.get("department") ?? "",
    churchTitle: formData.get("churchTitle") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };

  const { userId, roles, department, departments, churchTitle } = parsed.data;
  if (userId === me.id && !roles.includes("admin")) {
    return { error: "Você não pode remover o seu próprio acesso de administrador." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ roles: ["member", ...roles], department, departments, church_title: churchTitle })
    .eq("id", userId);

  if (error) {
    console.error("Falha ao atualizar acessos", error);
    return {
      error: error.message.includes("pelo menos um administrador")
        ? "O sistema precisa ter pelo menos um administrador."
        : "Não foi possível salvar. Tente novamente.",
    };
  }

  revalidatePath("/app/admin/usuarios");
  return { ok: true, savedAt: Date.now() };
}
