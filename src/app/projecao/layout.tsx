import { Suspense } from "react";

import { requireProfile } from "@/lib/auth/session";

export const metadata = { title: "Projeção" };

async function RequireProjection({ children }: { children: React.ReactNode }) {
  await requireProfile(["projection"]);
  return children;
}

export default function ProjectionLayout({ children }: LayoutProps<"/projecao">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-black" />}>
      <RequireProjection>{children}</RequireProjection>
    </Suspense>
  );
}
