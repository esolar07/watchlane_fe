"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CreditCard } from "lucide-react";
import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ACTIVATE_MESSAGE, BillingActionButton, UpgradeLink } from "@/components/BillingNotice";
import { useEntitlements } from "@/hooks/useEntitlements";
import { useMe } from "@/hooks/useMe";
import { useWorkspace } from "@/hooks/useWorkspace";
import { LEGACY_PLAN_SLUG } from "@/lib/plans";

// Pages a user without a plan can still open: plans, their plan/usage, account, help.
const UNGATED_PATHS = ["/pricing", "/settings", "/profile", "/help"];

function isUngatedPath(pathname: string): boolean {
  return UNGATED_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * The workspace's plan decides (entitlements.plan === null). The user's own plan is the fallback
 * only when there are no workspace entitlements to go on. While loading, the app renders normally.
 */
function useBillingRequired(): boolean {
  const { entitlements, error } = useEntitlements();
  const { activeWorkspace, isLoading: isWorkspaceLoading } = useWorkspace();
  const { user } = useMe();
  if (entitlements) return entitlements.plan === null;
  if (isWorkspaceLoading || (activeWorkspace && !error)) return false;
  return user?.currentPlan === null;
}

function BillingRequiredGate() {
  return (
    <div className="flex justify-center py-16">
      <Card className="w-full max-w-md text-center">
        <CardContent className="flex flex-col items-center gap-4 pt-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <CreditCard className="h-6 w-6 text-primary" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">{ACTIVATE_MESSAGE.replace(/\.$/, "")}</h2>
            <p className="text-sm text-muted-foreground">
              Your workspace is set up. Connecting mailboxes and monitoring start once a plan is active.
              Plans are activated by the Watchlane team.
            </p>
          </div>
          <div className="grid w-full gap-2">
            <BillingActionButton intent="activate" />
            <Button asChild variant="outline" className="w-full">
              <Link href="/pricing">View plans</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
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
  const billingRequired = useBillingRequired();
  const { entitlements } = useEntitlements();
  if (billingRequired && !isUngatedPath(pathname)) return <BillingRequiredGate />;
  const isLegacy = entitlements?.plan?.slug === LEGACY_PLAN_SLUG;
  if (!isLegacy || pathname !== "/dashboard") return <>{children}</>;
  return (
    <>
      <LegacyPlanBanner planName={entitlements.plan?.name ?? "Free (legacy)"} />
      {children}
    </>
  );
}
