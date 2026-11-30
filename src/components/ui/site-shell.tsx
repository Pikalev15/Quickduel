"use client";

import { usePathname } from "next/navigation";
import { PersistentHeaderContext, ProductHeaderContent } from "./product-header";
import { CommandPalette } from "./command-palette";

export function SiteShell({children}: {children: React.ReactNode}) {
  const path=usePathname();
  const show=path==="/" || /^\/(friends|history|leaderboard|profile|practice|daily|duel|onboarding|play|seasons|share|admin|privacy|terms)(\/|$)/.test(path);
  const commands=show && !/^\/(play|daily|duel|onboarding)(\/|$)/.test(path);
  return <PersistentHeaderContext.Provider value={show}>
    {show && <ProductHeaderContent />}
    {children}
    {commands && <CommandPalette />}
  </PersistentHeaderContext.Provider>;
}
