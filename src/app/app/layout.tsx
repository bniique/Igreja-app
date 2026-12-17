import { Suspense } from "react";
import Link from "next/link";

import { BackButton } from "@/components/app/back-button";
import { Brasao } from "@/components/app/brand";
import { UserMenu } from "@/components/app/user-menu";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="bg-marble flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 bg-primary pt-[env(safe-area-inset-top)] text-primary-foreground shadow-md">
        <div className="mx-auto flex h-16 w-full max-w-2xl items-center justify-between px-4">
          <div className="flex min-w-0 items-center gap-1">
            <Suspense fallback={null}>
            <BackButton />
          </Suspense>
            <Link href="/app" className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-sm">
                <Brasao size={34} />
              </span>
              <span className="min-w-0 overflow-hidden leading-tight whitespace-nowrap">
                <span className="block font-display text-sm font-extrabold tracking-wide">
                  AD BELÉM 06
                </span>
                <span className="block truncate text-xs text-primary-foreground/85">
                  Jardim Monte Alegre
                </span>
              </span>
            </Link>
          </div>
          <Suspense>
            <UserMenu />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
    </div>
  );
}
