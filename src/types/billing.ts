/** GET /api/billing/subscription — the signed-in user's own billing state. */
export interface BillingSubscription {
  plan: { slug: string; name: string } | null;
  trialEndsAt: string | null;
  subscription: {
    /** Stripe status: active, trialing, past_due, unpaid, canceled, incomplete, ... */
    status: string;
    /** Renewal date, or the last day of access when cancelAtPeriodEnd is true. */
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    paymentFailedAt: string | null;
    gracePeriodEndsAt: string | null;
  } | null;
  /** A Stripe customer exists, so the Customer Portal can open. */
  hasBillingAccount: boolean;
  accessPermitted: boolean;
  billingActionRequired: boolean;
}
