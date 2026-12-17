import { TelaClient } from "./tela-client";

export const metadata = { title: "Telão" };

/** Saída limpa para o telão/OBS: sem menus, barras de rolagem ou cursor. */
export default function TelaPage() {
  return <TelaClient />;
}
