// The only place that decides what a "choose a plan" button does.
// Self-service plans go through Stripe Checkout; paying customers change plans in the Stripe Customer Portal.

import { openBillingPortal, startCheckout } from "@/services/api";
import { isAlreadySubscribedError } from "@/lib/errors";

export type BillingIntent = "activate" | "upgrade" | "sales";

export interface PlanChoice {
  slug: string;
  name: string;
}

const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export function planActionLabel(intent: BillingIntent, plan?: PlanChoice): string {
  if (intent === "sales") return "Contact sales";
  return plan ? `Choose ${plan.name}` : "Choose a plan";
}

/** mailto: link for Enterprise, or null when no contact address is configured. */
export function salesContactHref(): string | null {
  if (!CONTACT_EMAIL) return null;
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Watchlane Enterprise")}`;
}

/** Sends the browser to Stripe Checkout. An existing subscriber is sent to the portal to switch plans instead. */
export async function goToCheckout(planSlug: string): Promise<void> {
  try {
    const { url } = await startCheckout(planSlug);
    window.location.assign(url);
  } catch (caught) {
    if (!isAlreadySubscribedError(caught)) throw caught;
    await goToBillingPortal();
  }
}

/** Sends the browser to the Stripe Customer Portal (payment method, invoices, plan change, cancellation). */
export async function goToBillingPortal(): Promise<void> {
  const { url } = await openBillingPortal();
  window.location.assign(url);
}
