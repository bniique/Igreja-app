import { redirect } from "next/navigation";

/** Pedir aviso agora fica em "Pedidos para a Mídia". */
export default function AvisosPage() {
  redirect("/app/briefing");
}
