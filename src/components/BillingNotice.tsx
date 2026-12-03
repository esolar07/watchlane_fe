"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useEntitlements } from "@/hooks/useEntitlements";
import { useBillingStatus } from "@/hooks/useBillingStatus";
import { goToBillingPortal, goToCheckout, planActionLabel, salesContactHref, type BillingIntent, type PlanChoice } from "@/lib/billing-action";
import { countWithUnit, LIMIT_FEATURE_ORDER } from "@/lib/plans";
import {
  isFeatureUnavailableError,
  isLimitReachedError,
  isPaymentOverdueError,
  isSubscriptionRequiredError,
  isTrialExpiredError,
} from "@/lib/errors";
import { TRIAL_LENGTH_DAYS } from "@/lib/trial";
import { humanizeFeatureKey } from "@/types/plan";
import type { BooleanFeatureKey, LimitFeatureKey } from "@/types/entitlements";

export const ACTIVATE_MESSAGE = "Choose a plan to activate Watchlane.";
export const TRIAL_ENDED_TITLE = `Your ${TRIAL_LENGTH_DAYS}-day free trial has ended`;
export const TRIAL_ENDED_MESSAGE = `${TRIAL_ENDED_TITLE}. Upgrade to keep using Watchlane. Your data is safe.`;
export const PAYMENT_OVERDUE_TITLE = "Watchlane is paused: payment required";
export const PAYMENT_OVERDUE_MESSAGE = "Your last payment didn't go through. Update your payment method to resume Watchlane. Your data is safe.";

/** The no-plan message: payment or trial wording when that's why there's no plan, generic otherwise. */
function useNoPlanMessage(): string {
  const kind = useBillingStatus().kind;
  if (kind === "payment_overdue") return PAYMENT_OVERDUE_MESSAGE;
  return kind === "trial_expired" ? TRIAL_ENDED_MESSAGE : ACTIVATE_MESSAGE;
}

function isLimitKey(key: string | undefined): key is LimitFeatureKey {
  return LIMIT_FEATURE_ORDER.includes(key as LimitFeatureKey);
}

function limitMessage(planName: string, feature: string | undefined, limit: number): string {
  const allowance = isLimitKey(feature) ? countWithUnit(feature, limit) : `a limit of ${limit}`;
  return `Your ${planName} plan includes ${allowance}. Upgrade to add more.`;
}

/** Readable text for a 402 / 403 entitlement error, or null for any other error. */
export function describeBillingError(thrown: unknown, planName: string): string | null {
  if (isPaymentOverdueError(thrown)) return PAYMENT_OVERDUE_MESSAGE;
  if (isTrialExpiredError(thrown)) return TRIAL_ENDED_MESSAGE;
  if (isSubscriptionRequiredError(thrown)) return ACTIVATE_MESSAGE;
  if (isLimitReachedError(thrown)) return limitMessage(planName, thrown.body.feature, thrown.body.limit ?? 0);
  if (isFeatureUnavailableError(thrown)) {
    return `${humanizeFeatureKey(thrown.body.feature ?? "This feature")} isn't included in your ${planName} plan.`;
  }
  return null;
}

function usePlanName(): string {
  const { entitlements } = useEntitlements();
  return entitlements?.plan?.name ?? "current";
}

export function UpgradeLink({ label = "View plans", href = "/pricing" }: { label?: string; href?: string }) {
  return (
    <Link href={href} className="font-medium text-primary underline-offset-4 hover:underline">
      {label}
    </Link>
  );
}

function BillingCallout({ message, linkLabel = "View plans" }: { message: string; linkLabel?: string }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-warning/20 bg-warning/8 px-3 py-2 text-sm text-foreground">
      <Lock className="h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
      {message === PAYMENT_OVERDUE_MESSAGE ? <UpgradeLink label="Open Billing" href="/billing" /> : <UpgradeLink label={linkLabel} />}
    </div>
  );
}

/**
 * Shows any caught error. Entitlement errors (402 / 403) get the shared billing message and a
 * link to plans; strings and other errors render as a plain error line.
 */
export function BillingErrorMessage({ error }: { error: unknown }) {
  const planName = usePlanName();
  if (!error) return null;
  const billingMessage = describeBillingError(error, planName);
  if (billingMessage) return <BillingCallout message={billingMessage} linkLabel={isTrialExpiredError(error) ? "Upgrade" : "View plans"} />;
  const text = typeof error === "string" ? error : error instanceof Error ? error.message : "Something went wrong.";
  return <p role="alert" className="text-sm text-destructive">{text}</p>;
}

/** Shown before the user hits the server limit. Renders nothing while within the limit. */
export function LimitReachedHint({ feature }: { feature: LimitFeatureKey }) {
  const { entitlements, isAtLimit } = useEntitlements();
  const noPlanMessage = useNoPlanMessage();
  if (!entitlements || !isAtLimit(feature)) return null;
  if (!entitlements.plan) return <BillingCallout message={noPlanMessage} />;
  const limit = entitlements.features[feature] ?? 0;
  return <BillingCallout message={limitMessage(entitlements.plan.name, feature, limit)} />;
}

/** Shown where a feature's controls are locked. Renders nothing when the plan includes it. */
export function FeatureLockedHint({ feature }: { feature: BooleanFeatureKey }) {
  const { entitlements, hasFeature } = useEntitlements();
  const noPlanMessage = useNoPlanMessage();
  if (!entitlements || hasFeature(feature)) return null;
  if (!entitlements.plan) return <BillingCallout message={noPlanMessage} />;
  return <BillingCallout message={`${humanizeFeatureKey(feature)} isn't included in your ${entitlements.plan.name} plan.`} />;
}

interface BillingActionButtonProps {
  intent: BillingIntent;
  /** The plan being requested; the button reads "Choose <plan>". */
  plan?: PlanChoice;
  variant?: "default" | "outline";
}

/** Choose a plan (Stripe Checkout), or "Contact sales" for Enterprise. */
export function BillingActionButton({ intent, plan, variant = "default" }: BillingActionButtonProps) {
  if (intent === "sales") return <SalesContactButton variant={variant} />;
  if (!plan) return <Button asChild variant={variant} className="w-full"><Link href="/pricing">{planActionLabel(intent)}</Link></Button>;
  return <RedirectButton label={planActionLabel(intent, plan)} variant={variant} className="w-full" onRedirect={() => goToCheckout(plan.slug)} />;
}

/** Opens the Stripe Customer Portal: payment method, invoices, plan changes and cancellation. */
export function ManageBillingButton({ label = "Manage billing", variant = "default", className }: { label?: string; variant?: "default" | "outline"; className?: string }) {
  return <RedirectButton label={label} variant={variant} className={className} onRedirect={goToBillingPortal} />;
}

function SalesContactButton({ variant }: { variant: "default" | "outline" }) {
  const href = salesContactHref();
  if (!href) return <p className="text-sm text-muted-foreground">Contact the Watchlane team to discuss Enterprise.</p>;
  return <Button asChild variant={variant} className="w-full"><a href={href}>Contact sales</a></Button>;
}

function RedirectButton({ label, variant, className, onRedirect }: { label: string; variant: "default" | "outline"; className?: string; onRedirect: () => Promise<void> }) {
  const [isRedirecting, setIsRedirecting] = useState(false);
  useResetWhenRestoredFromHistory(setIsRedirecting);
  async function handleClick() {
    setIsRedirecting(true);
    try {
      await onRedirect();
    } catch (caught) {
      setIsRedirecting(false);
      toast.error(caught instanceof Error ? caught.message : "Couldn't open billing. Please try again.");
    }
  }
  return (
    <Button variant={variant} className={className} disabled={isRedirecting} onClick={handleClick}>
      {isRedirecting ? "Redirecting…" : label}
    </Button>
  );
}

// Coming back from Stripe with the browser's Back button restores the page as it was ("Redirecting…").
function useResetWhenRestoredFromHistory(setRedirecting: (isRedirecting: boolean) => void) {
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) setRedirecting(false); };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [setRedirecting]);
}
