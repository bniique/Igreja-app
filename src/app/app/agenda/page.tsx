import { redirect } from "next/navigation";

/** A agenda dos departamentos agora fica dentro da Programação. */
export default function AgendaPage() {
  redirect("/app/cultos");
}
