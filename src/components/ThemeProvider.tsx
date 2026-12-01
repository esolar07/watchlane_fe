"use client";

import { usePathname } from "next/navigation";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";
import type { ReactNode } from "react";

/** Pages that always render in light mode, whatever the user picked. */
const LIGHT_ONLY_PATHS = ["/login", "/signup", "/onboarding"];

function forcedThemeFor(pathname: string | null): string | undefined {
  const isLightOnly = LIGHT_ONLY_PATHS.some((path) => pathname === path || pathname?.startsWith(`${path}/`));
  return isLightOnly ? "light" : undefined;
}

/**
 * Light / dark / system theme, stored per browser. Sets class="dark" on <html>.
 * Login and signup are forced light; the user's saved choice still applies everywhere else.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const forcedTheme = forcedThemeFor(usePathname());
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange forcedTheme={forcedTheme}>
      {children}
    </NextThemesProvider>
  );
}

/** Toasts follow the app theme (including a page's forced theme). */
export function ThemedToaster() {
  const { forcedTheme, resolvedTheme } = useTheme();
  return <Toaster richColors theme={(forcedTheme ?? resolvedTheme) === "dark" ? "dark" : "light"} />;
}
