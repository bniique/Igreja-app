import Image from "next/image";

import { cn } from "@/lib/utils";

/** Brasão da AD Belém (Ministério do Belém — São Paulo). */
export function Brasao({ size = 40, className, priority }: { size?: number; className?: string; priority?: boolean }) {
  // Proporção do brasão recortado: 767 × 939
  return (
    <Image
      src="/brand/brasao.png"
      alt="Brasão da Assembleia de Deus — Ministério do Belém"
      width={Math.round(size * (767 / 939))}
      height={size}
      className={cn("h-auto", className)}
      priority={priority}
    />
  );
}
