const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Days in a trial, for copy only. The backend decides the actual end date. */
export const TRIAL_LENGTH_DAYS = 7;

/** The banner turns urgent with this many days (or fewer) left. */
export const TRIAL_URGENT_DAYS = 2;

export type BillingStatus =
  | { kind: "loading" }
  | { kind: "trial"; endsAt: Date; daysLeft: number }
  | { kind: "trial_expired"; endedAt: Date | null }
  | { kind: "no_plan" }
  /** A payment failed and the grace period ended; the plan returns once the payment method is fixed. */
  | { kind: "payment_overdue"; graceEndedAt: Date }
  | { kind: "paid" };

interface BillingInput {
  plan: { slug: string; name: string } | null;
  trialEndsAt: string | null;
  trialExpired?: boolean;
  gracePeriodEndsAt?: string | null;
}

export function resolveBillingStatus(input: BillingInput, now: number = Date.now()): BillingStatus {
  const graceEndsAt = input.gracePeriodEndsAt ? new Date(input.gracePeriodEndsAt) : null;
  if (graceEndsAt && graceEndsAt.getTime() <= now) return { kind: "payment_overdue", graceEndedAt: graceEndsAt };
  const endsAt = input.trialEndsAt ? new Date(input.trialEndsAt) : null;
  const ended = input.trialExpired || (endsAt !== null && endsAt.getTime() <= now);
  if (!input.plan || (endsAt && ended)) {
    return endsAt || input.trialExpired ? { kind: "trial_expired", endedAt: endsAt } : { kind: "no_plan" };
  }
  if (!endsAt) return { kind: "paid" };
  return { kind: "trial", endsAt, daysLeft: Math.max(1, Math.ceil((endsAt.getTime() - now) / MS_PER_DAY)) };
}

export function isBillingRequired(status: BillingStatus): boolean {
  return status.kind === "trial_expired" || status.kind === "no_plan" || status.kind === "payment_overdue";
}

export function formatTrialDate(date: Date): string {
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

/** "3 days left", or "Last day" when under 24h remain. */
export function trialDaysLeftLabel(daysLeft: number): string {
  if (daysLeft <= 1) return "last day";
  return `${daysLeft} days left`;
}
