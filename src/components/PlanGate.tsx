"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ACTIVATE_MESSAGE, TRIAL_ENDED_TITLE, UpgradeLink } from "@/components/BillingNotice";
import { PlanCards } from "@/components/PlanCards";
import { TrialBanner } from "@/components/TrialBanner";
import { useAuth } from "@/components/AuthProvider";
import { useEntitlements } from "@/hooks/useEntitlements";
import { useBillingStatus } from "@/hooks/useBillingStatus";
import { LEGACY_PLAN_SLUG } from "@/lib/plans";
import { isBillingRequired, type BillingStatus } from "@/lib/trial";

// Pages a user without a plan can still open: plans, their plan/usage, account, help.
const UNGATED_PATHS = ["/pricing", "/settings", "/profile", "/help"];

function isUngatedPath(pathname: string): boolean {
  return UNGATED_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

function UpgradeScreen({ status }: { status: BillingStatus }) {
  const { logout } = useAuth();
  const title = status.kind === "trial_expired" ? TRIAL_ENDED_TITLE : ACTIVATE_MESSAGE.replace(/\.$/, "");
  return (
    <div className="mx-auto max-w-6xl space-y-8 py-6">
      <div className="mx-auto max-w-2xl space-y-3 text-center">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-muted-foreground">
          Choose a plan to keep monitoring your mailboxes. Plans are activated by the Watchlane team.
        </p>
        <div className="mx-auto flex max-w-xl items-start gap-2 rounded-md border bg-muted/40 px-4 py-3 text-left text-sm">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            Your data is safe. Your workspace, teams, rules and mailbox connections are kept while you choose a plan.
          </span>
        </div>
      </div>
      <PlanCards />
      <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
        <Button asChild variant="ghost" size="sm"><Link href="/settings">Settings</Link></Button>
        <Button asChild variant="ghost" size="sm"><Link href="/profile">Profile</Link></Button>
        <Button variant="ghost" size="sm" onClick={logout}>Log out</Button>
      </div>
    </div>
  );
}

function LegacyPlanBanner({ planName }: { planName: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border bg-muted/40 px-4 py-2 text-sm text-muted-foreground">
      <span>You&rsquo;re on {planName}. Your current limits stay in place until you choose a paid plan.</span>
      <UpgradeLink label="Compare plans" />
    </div>
  );
}

export function PlanGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const status = useBillingStatus();
  const { entitlements } = useEntitlements();
  if (isBillingRequired(status) && !isUngatedPath(pathname)) return <UpgradeScreen status={status} />;
  const isLegacy = entitlements?.plan?.slug === LEGACY_PLAN_SLUG;
  return (
    <>
      {status.kind === "trial" && <TrialBanner daysLeft={status.daysLeft} />}
      {isLegacy && pathname === "/dashboard" && (
        <LegacyPlanBanner planName={entitlements.plan?.name ?? "Free (legacy)"} />
      )}
      {children}
    </>
  );
}
