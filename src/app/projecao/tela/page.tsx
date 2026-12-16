export const metadata = { title: "Telão" };

/** Saída limpa para o telão/OBS: sem menus, scrollbars ou cursor. Conteúdo na Fase 4. */
export default function TelaPage() {
  return <div className="fixed inset-0 cursor-none overflow-hidden bg-black" aria-hidden />;
}
