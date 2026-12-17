import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/auth/session";
import { firstName as getFirstName } from "@/lib/names";

export async function UserMenu() {
  const profile = await getCurrentProfile();
  const firstName = getFirstName(profile?.full_name) || "Irmão(ã)";
  return (
    <div className="flex shrink-0 items-center gap-1">
      <span className="hidden max-w-24 truncate min-[360px]:inline min-[400px]:max-w-32 text-sm text-primary-foreground/90">{firstName}</span>
      <form action="/auth/signout" method="post">
        <Button
          type="submit"
          variant="ghost"
          size="icon"
          aria-label="Sair"
          className="text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"
        >
          <LogOut />
        </Button>
      </form>
    </div>
  );
}
