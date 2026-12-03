"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CreditCard, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ACTIVATE_MESSAGE, ManageBillingButton, PAYMENT_OVERDUE_MESSAGE, PAYMENT_OVERDUE_TITLE, TRIAL_ENDED_TITLE, UpgradeLink } from "@/components/BillingNotice";
import { PlanPicker } from "@/components/PlanCards";
import { useAuth } from "@/components/AuthProvider";
import { useEntitlements } from "@/hooks/useEntitlements";
import { useBillingStatus, useManagesBilling } from "@/hooks/useBillingStatus";
import { useWorkspace } from "@/hooks/useWorkspace";
import { LEGACY_PLAN_SLUG } from "@/lib/plans";
import { isBillingRequired, type BillingStatus } from "@/lib/trial";

// Pages a user without a plan can still open: plans, billing, their plan/usage, account, help.
const UNGATED_PATHS = ["/pricing", "/billing", "/settings", "/profile", "/help"];

function isUngatedPath(pathname: string): boolean {
  return UNGATED_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

function LockedScreenLinks() {
  const { logout } = useAuth();
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 pb-6 text-sm">
      <Button asChild variant="ghost" size="sm"><Link href="/billing">Billing</Link></Button>
      <Button asChild variant="ghost" size="sm"><Link href="/settings">Settings</Link></Button>
      <Button asChild variant="ghost" size="sm"><Link href="/profile">Profile</Link></Button>
      <Button variant="ghost" size="sm" onClick={logout}>Log out</Button>
    </div>
  );
}

function DataIsSafeNote({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-xl items-start gap-2 rounded-md border bg-muted/40 px-4 py-3 text-left text-sm text-foreground">
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

function LockedNotice({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div>
      <section className="mx-auto max-w-2xl space-y-6 py-16 text-center">
        <CreditCard className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden="true" />
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <p className="text-muted-foreground">{message}</p>
        </div>
        {action && <div className="flex justify-center">{action}</div>}
        <DataIsSafeNote>Your workspace, teams, rules, mailbox connections and history are kept. Monitoring resumes as soon as billing is sorted.</DataIsSafeNote>
      </section>
      <LockedScreenLinks />
    </div>
  );
}

/** What a locked workspace shows: only its owner can fix billing, so other members are told who can. */
function LockedScreen({ status }: { status: BillingStatus }) {
  const { activeWorkspace } = useWorkspace();
  const managesBilling = useManagesBilling();
  if (activeWorkspace && !managesBilling) {
    return <LockedNotice title={`${activeWorkspace.name} is paused`} message="Billing for this workspace is managed by its owner. Ask them to choose a plan or update the payment method." />;
  }
  if (status.kind === "payment_overdue") {
    return <LockedNotice title={PAYMENT_OVERDUE_TITLE} message={PAYMENT_OVERDUE_MESSAGE} action={<ManageBillingButton label="Update payment method" />} />;
  }
  return <UpgradeScreen status={status} />;
}

function UpgradeScreen({ status }: { status: BillingStatus }) {
  const title = status.kind === "trial_expired" ? TRIAL_ENDED_TITLE : ACTIVATE_MESSAGE.replace(/\.$/, "");
  return (
    <div>
      <PlanPicker
        title={title}
        subtitle={
          <div className="space-y-4">
            <p>Choose a plan to keep monitoring your mailboxes.</p>
            <DataIsSafeNote>
              Your data is safe. Your workspace, teams, rules and mailbox connections are kept while you choose a plan.
            </DataIsSafeNote>
          </div>
        }
      />
      <LockedScreenLinks />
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
  if (isBillingRequired(status) && !isUngatedPath(pathname)) return <LockedScreen status={status} />;
  const isLegacy = entitlements?.plan?.slug === LEGACY_PLAN_SLUG;
  return (
    <>
      {isLegacy && pathname === "/dashboard" && (
        <LegacyPlanBanner planName={entitlements.plan?.name ?? "Free (legacy)"} />
      )}
      {children}
    </>
  );
}
