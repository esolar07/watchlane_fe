"use client";

import { useState, useCallback, type CSSProperties, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { TopNav } from "@/components/TopNav";
import { TRIAL_BAR_HEIGHT, TrialBanner, useTrialBar } from "@/components/TrialBanner";
import { PaymentBanner, usePaymentGraceBar } from "@/components/PaymentBanner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/teams": "Teams",
  "/workspace": "Workspaces",
  "/reports": "Reports",
  "/profile": "Profile",
  "/settings": "Settings",
  "/pricing": "Plans",
  "/billing": "Billing",
  "/help": "Help & Definitions",
};

function getPageTitle(pathname: string): string {
  for (const [path, title] of Object.entries(pageTitles)) {
    if (pathname === path || pathname.startsWith(path + "/")) {
      return title;
    }
  }
  return "Dashboard";
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const title = getPageTitle(pathname);
  const trialBar = useTrialBar();
  const paymentBar = usePaymentGraceBar();
  const shellStyle = { "--trial-bar-h": trialBar.visible || paymentBar.visible ? TRIAL_BAR_HEIGHT : "0px" } as CSSProperties;

  const handleMobileClose = useCallback(() => setMobileOpen(false), []);
  const handleMobileOpen = useCallback(() => setMobileOpen(true), []);

  return (
    <TooltipProvider delayDuration={200}>
      <div className="min-h-screen bg-background" style={shellStyle}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:shadow-lg"
        >
          Skip to content
        </a>

        {paymentBar.visible && paymentBar.graceEndsAt ? (
          <PaymentBanner graceEndsAt={paymentBar.graceEndsAt} isOwner={paymentBar.isOwner} />
        ) : (
          trialBar.visible && <TrialBanner daysLeft={trialBar.daysLeft} onDismiss={trialBar.dismiss} />
        )}
        <Sidebar
          collapsed={collapsed}
          onToggle={() => setCollapsed(!collapsed)}
          mobileOpen={mobileOpen}
          onMobileClose={handleMobileClose}
        />
        <TopNav
          title={title}
          sidebarCollapsed={collapsed}
          onMobileMenuOpen={handleMobileOpen}
        />

        <main
          id="main-content"
          className={cn(
            "pt-[calc(3rem+var(--trial-bar-h,0px))] transition-all duration-300",
            "pl-0 md:pl-[220px]",
            collapsed && "md:pl-[68px]",
          )}
        >
          <div className="relative mx-auto min-h-[calc(100vh-3rem-var(--trial-bar-h,0px))] w-full max-w-[1440px] p-4 md:px-6 md:py-6">{children}</div>
        </main>
      </div>
    </TooltipProvider>
  );
}
