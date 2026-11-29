"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEntitlements } from "@/hooks/useEntitlements";
import { getBillingAction, type BillingIntent } from "@/lib/billing-action";
import { countWithUnit, LIMIT_FEATURE_ORDER } from "@/lib/plans";
import {
  isFeatureUnavailableError,
  isLimitReachedError,
  isSubscriptionRequiredError,
} from "@/lib/errors";
import { humanizeFeatureKey } from "@/types/plan";
import type { BooleanFeatureKey, LimitFeatureKey } from "@/types/entitlements";

export const ACTIVATE_MESSAGE = "Choose a plan to activate Watchlane.";

function isLimitKey(key: string | undefined): key is LimitFeatureKey {
  return LIMIT_FEATURE_ORDER.includes(key as LimitFeatureKey);
}

function limitMessage(planName: string, feature: string | undefined, limit: number): string {
  const allowance = isLimitKey(feature) ? countWithUnit(feature, limit) : `a limit of ${limit}`;
  return `Your ${planName} plan includes ${allowance}. Upgrade to add more.`;
}

/** Readable text for a 402 / 403 entitlement error, or null for any other error. */
export function describeBillingError(thrown: unknown, planName: string): string | null {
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

export function UpgradeLink({ label = "View plans" }: { label?: string }) {
  return (
    <Link href="/pricing" className="font-medium text-primary underline-offset-4 hover:underline">
      {label}
    </Link>
  );
}

function BillingCallout({ message }: { message: string }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-amber-300/60 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
      <Lock className="h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
      <UpgradeLink />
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
  if (billingMessage) return <BillingCallout message={billingMessage} />;
  const text = typeof error === "string" ? error : error instanceof Error ? error.message : "Something went wrong.";
  return <p role="alert" className="text-sm text-destructive">{text}</p>;
}

/** Shown before the user hits the server limit. Renders nothing while within the limit. */
export function LimitReachedHint({ feature }: { feature: LimitFeatureKey }) {
  const { entitlements, isAtLimit } = useEntitlements();
  if (!entitlements || !isAtLimit(feature)) return null;
  if (!entitlements.plan) return <BillingCallout message={ACTIVATE_MESSAGE} />;
  const limit = entitlements.features[feature] ?? 0;
  return <BillingCallout message={limitMessage(entitlements.plan.name, feature, limit)} />;
}

/** Shown where a feature's controls are locked. Renders nothing when the plan includes it. */
export function FeatureLockedHint({ feature }: { feature: BooleanFeatureKey }) {
  const { entitlements, hasFeature } = useEntitlements();
  if (!entitlements || hasFeature(feature)) return null;
  if (!entitlements.plan) return <BillingCallout message={ACTIVATE_MESSAGE} />;
  return <BillingCallout message={`${humanizeFeatureKey(feature)} isn't included in your ${entitlements.plan.name} plan.`} />;
}

const FALLBACK_TEXT: Record<BillingIntent, string> = {
  activate: "Contact your Watchlane admin to activate a plan.",
  upgrade: "Contact your Watchlane admin to change your plan.",
  sales: "Contact your Watchlane admin to discuss Enterprise.",
};

export function BillingActionButton({ intent, variant = "default" }: { intent: BillingIntent; variant?: "default" | "outline" }) {
  const action = getBillingAction(intent);
  if (!action.href) return <p className="text-sm text-muted-foreground">{FALLBACK_TEXT[intent]}</p>;
  return (
    <Button asChild variant={variant} className="w-full">
      <a href={action.href}>{action.label}</a>
    </Button>
  );
}
