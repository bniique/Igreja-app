import { redirect } from "next/navigation";

import { BEHANCE_URL } from "@/lib/share";

/** A galeria pós-culto agora é o Behance da mídia. */
export default function GaleriaPage() {
  redirect(BEHANCE_URL);
}
