import "server-only";

import { notify } from "./server";

/** Avisa o admin do app (só quem tem a role admin) que uma pessoa nova criou conta. */
export function notifyNewMember(userId: string, name: string | null | undefined) {
  const who = name?.trim() || "Uma pessoa nova";
  return notify(
    { roles: ["admin"], exclude: userId },
    { title: "Novo cadastro no app", body: `${who} acabou de entrar. Toque para ver em Membros e Acessos.`, url: "/app/admin/usuarios" },
  );
}
