import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";

import { UserMenu } from "@/components/app/user-menu";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 bg-primary pt-[env(safe-area-inset-top)] text-primary-foreground">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-4">
          <Link href="/app" className="flex items-center gap-2 font-semibold">
            <Image src="/icons/icon-192.png" alt="" width={28} height={28} className="rounded-md" />
            AD Belém JMA
          </Link>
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
