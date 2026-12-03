"use client";

import { AlertTriangle } from "lucide-react";
import { ManageBillingButton } from "@/components/BillingNotice";
import { TRIAL_BAR_HEIGHT } from "@/components/TrialBanner";
import { useEntitlements } from "@/hooks/useEntitlements";
import { useBillingStatus, useManagesBilling } from "@/hooks/useBillingStatus";
import { formatTrialDate } from "@/lib/trial";

/**
 * A failed payment is being retried: access continues until the grace period ends.
 * The backend drops the plan once the grace period is over, so "plan + grace date" means "still in grace".
 */
export function usePaymentGraceBar() {
  const { entitlements } = useEntitlements();
  const isOwner = useManagesBilling();
  // Already-loaded entitlements can outlive the grace period; the billing status compares the date too.
  const isOverdue = useBillingStatus().kind === "payment_overdue";
  const graceEndsAt = !isOverdue && entitlements?.plan && entitlements.gracePeriodEndsAt ? new Date(entitlements.gracePeriodEndsAt) : null;
  return { visible: graceEndsAt !== null, graceEndsAt, isOwner };
}

/** Persistent (not dismissible) bar above the app while a payment is overdue. */
export function PaymentBanner({ graceEndsAt, isOwner }: { graceEndsAt: Date; isOwner: boolean }) {
  const deadline = formatTrialDate(graceEndsAt);
  const shortDeadline = graceEndsAt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return (
    <div
      role="alert"
      style={{ height: TRIAL_BAR_HEIGHT }}
      className="fixed inset-x-0 top-0 z-40 flex items-center justify-center gap-3 border-b border-warning/40 bg-[color-mix(in_oklab,var(--warning)_12%,var(--background))] px-4 text-sm text-foreground"
    >
      <AlertTriangle className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
      <span className="truncate">
        <span className="font-medium">Payment failed.</span>{" "}
        <span className="sm:hidden">{isOwner ? `Fix by ${shortDeadline}.` : "Ask the owner to fix billing."}</span>
        <span className="max-sm:hidden">
          {isOwner ? `Update your payment method by ${deadline} to keep Watchlane running.` : `The workspace owner needs to update billing by ${deadline} to keep Watchlane running.`}
        </span>
      </span>
      {isOwner && <ManageBillingButton label="Update payment" className="h-7 shrink-0 px-3 text-xs font-semibold" />}
    </div>
  );
}
