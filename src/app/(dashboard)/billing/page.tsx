"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, CreditCard, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ManageBillingButton } from "@/components/BillingNotice";
import { Section } from "@/components/settings/SettingsParts";
import { useManagesBilling } from "@/hooks/useBillingStatus";
import { hasLiveSubscription, isPlanActivated, useBillingSubscription } from "@/hooks/useBillingSubscription";
import { salesContactHref } from "@/lib/billing-action";
import { formatTrialDate } from "@/lib/trial";
import { cn } from "@/lib/utils";
import type { BillingSubscription } from "@/types/billing";

export default function BillingPage() {
  return (
    <Suspense fallback={null}>
      <BillingContent />
    </Suspense>
  );
}

function BillingContent() {
  const returnedFromCheckout = useSearchParams().get("checkout") === "success";
  const { billing, error, isActivating } = useBillingSubscription(returnedFromCheckout);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Billing</h1>
        <p className="text-muted-foreground">Your plan, payment method and invoices. Your plan applies to every workspace you own.</p>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {returnedFromCheckout && <CheckoutReturnNotice billing={billing} isActivating={isActivating} />}
      {billing && <PaymentProblemNotice billing={billing} />}
      {billing ? <PlanSummary billing={billing} isActivating={isActivating} /> : !error && <LoadingCard />}
      <p className="text-center text-xs text-muted-foreground">
        Payments are processed securely by Stripe. Workspaces owned by someone else are billed to their owner.
        <SalesContactLine />
      </p>
    </div>
  );
}

function CheckoutReturnNotice({ billing, isActivating }: { billing: BillingSubscription | null; isActivating: boolean }) {
  if (billing?.subscription?.paymentFailedAt) return null;
  if (isActivating) return <Notice tone="muted" icon={<Loader2 className="h-4 w-4 animate-spin" />}>Confirming your payment. Activating your plan…</Notice>;
  if (billing && isPlanActivated(billing)) return <Notice tone="success" icon={<CheckCircle2 className="h-4 w-4" />}>You&rsquo;re all set. {billing.plan?.name ?? "Your plan"} is active.</Notice>;
  return <Notice tone="muted" icon={<Loader2 className="h-4 w-4" />}>We haven&rsquo;t received confirmation of a payment yet. If you just paid, refresh this page in a minute.</Notice>;
}

function PaymentProblemNotice({ billing }: { billing: BillingSubscription }) {
  const subscription = billing.subscription;
  if (!subscription?.paymentFailedAt) return null;
  const graceEnd = subscription.gracePeriodEndsAt ? formatTrialDate(new Date(subscription.gracePeriodEndsAt)) : null;
  const message = billing.accessPermitted
    ? `Your payment on ${formatTrialDate(new Date(subscription.paymentFailedAt))} failed. Stripe will retry it; update your payment method${graceEnd ? ` by ${graceEnd}` : ""} to avoid any interruption.`
    : "Watchlane is paused because your payment failed. Update your payment method to resume. Your data is safe.";
  return (
    <Notice tone="warning" icon={<AlertTriangle className="h-4 w-4" />} action={<ManageBillingButton label="Update payment method" />}>
      {message}
    </Notice>
  );
}

function PlanSummary({ billing, isActivating }: { billing: BillingSubscription; isActivating: boolean }) {
  const live = hasLiveSubscription(billing);
  const managesBilling = useManagesBilling();
  return (
    <Section title="Plan" description="Billed monthly in USD." icon={CreditCard} action={/* Until the webhook lands, a second Checkout would be a second purchase. */ !isActivating && <PlanActions billing={billing} />}>
      <div className="space-y-2 px-6 py-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xl font-bold">{billing.plan?.name ?? "No active plan"}</span>
          <StatusBadge billing={billing} />
        </div>
        <p className="text-sm text-muted-foreground">{periodLine(billing, managesBilling)}</p>
        {live && <p className="text-sm text-muted-foreground">Change plan, update your card, download invoices or cancel in Manage billing.</p>}
      </div>
    </Section>
  );
}

function PlanActions({ billing }: { billing: BillingSubscription }) {
  const managesBilling = useManagesBilling();
  if (hasLiveSubscription(billing)) return <ManageBillingButton />;
  return (
    <div className="flex flex-wrap gap-2">
      {billing.hasBillingAccount && <ManageBillingButton variant="outline" />}
      {managesBilling && <Button asChild><Link href="/pricing">Choose a plan</Link></Button>}
    </div>
  );
}

function periodLine(billing: BillingSubscription, managesBilling: boolean): string {
  const subscription = billing.subscription;
  const periodEnd = subscription?.currentPeriodEnd ? formatTrialDate(new Date(subscription.currentPeriodEnd)) : null;
  if (subscription?.paymentFailedAt) return "Your latest payment hasn't gone through yet.";
  if (subscription && hasLiveSubscription(billing) && periodEnd) {
    return subscription.cancelAtPeriodEnd ? `Cancelled. You keep access until ${periodEnd}.` : `Renews on ${periodEnd}.`;
  }
  if (billing.trialEndsAt && billing.plan) return `Free trial ends ${formatTrialDate(new Date(billing.trialEndsAt))}.`;
  if (billing.plan) return "Your plan is managed by the Watchlane team.";
  if (!managesBilling) return "You don't have a plan of your own. The workspace you're in is billed to its owner.";
  return "Choose a plan to start monitoring. Your workspaces and data are kept in the meantime.";
}

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  trialing: "Trial",
  past_due: "Payment overdue",
  unpaid: "Payment overdue",
  canceled: "Cancelled",
  incomplete: "Awaiting payment",
  incomplete_expired: "Expired",
  paused: "Paused",
};

function StatusBadge({ billing }: { billing: BillingSubscription }) {
  const subscription = billing.subscription;
  if (!subscription) return billing.trialEndsAt && billing.plan ? <Badge tone="warning">Free trial</Badge> : null;
  if (subscription.cancelAtPeriodEnd && hasLiveSubscription(billing)) return <Badge tone="muted">Cancels at period end</Badge>;
  const tone = subscription.status === "active" ? "success" : subscription.paymentFailedAt ? "warning" : "muted";
  return <Badge tone={tone}>{STATUS_LABELS[subscription.status] ?? subscription.status}</Badge>;
}

type Tone = "success" | "warning" | "muted";

function Badge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        tone === "success" && "bg-success/12 text-success",
        tone === "warning" && "bg-warning/12 text-warning",
        tone === "muted" && "border text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}

function Notice({ tone, icon, action, children }: { tone: Tone; icon: React.ReactNode; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div
      role={tone === "warning" ? "alert" : "status"}
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3 text-sm",
        tone === "success" && "border-success/30 bg-success/8",
        tone === "warning" && "border-warning/40 bg-warning/10",
        tone === "muted" && "bg-muted/40",
      )}
    >
      <span className="shrink-0">{icon}</span>
      <span className={cn("min-w-0 flex-1", action && "basis-60")}>{children}</span>
      {action}
    </div>
  );
}

function LoadingCard() {
  return (
    <div className="flex justify-center rounded-lg border py-12">
      <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

function SalesContactLine() {
  const href = salesContactHref();
  if (!href) return null;
  return <> Need Enterprise? <a href={href} className="font-medium text-primary hover:underline">Contact sales</a>.</>;
}
