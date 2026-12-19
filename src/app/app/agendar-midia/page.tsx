import { redirect } from "next/navigation";

/** "Agendar com a Mídia" agora fica dentro de Pedidos e Agenda da Mídia (links antigos continuam funcionando). */
export default function AgendarMidiaPage() {
  redirect("/app/briefing?novo=agendar");
}
