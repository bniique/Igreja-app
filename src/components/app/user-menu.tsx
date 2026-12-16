import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/auth/session";

export async function UserMenu() {
  const profile = await getCurrentProfile();
  const firstName = profile?.full_name.split(" ")[0] || "Irmão(ã)";
  return (
    <div className="flex items-center gap-2">
      <span className="max-w-32 truncate text-sm text-primary-foreground/90">{firstName}</span>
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
