"use client";

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";
import type { ReactNode } from "react";

/** Light / dark / system theme, stored per browser. Sets class="dark" on <html>. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  );
}

/** Toasts follow the app theme. */
export function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return <Toaster richColors theme={resolvedTheme === "dark" ? "dark" : "light"} />;
}
