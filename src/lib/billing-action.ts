// The only place that decides what a "get a plan" button does.
// Plans are assigned by an admin until Stripe exists; replace this with checkout / customer portal then.

export type BillingIntent = "activate" | "upgrade" | "sales";

export interface BillingAction {
  label: string;
  /** null when no contact address is configured. */
  href: string | null;
}

const LABELS: Record<BillingIntent, string> = {
  activate: "Request activation",
  upgrade: "Contact us",
  sales: "Contact sales",
};

const EMAIL_SUBJECTS: Record<BillingIntent, string> = {
  activate: "Activate my Watchlane plan",
  upgrade: "Change my Watchlane plan",
  sales: "Watchlane Enterprise",
};

const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export function getBillingAction(intent: BillingIntent): BillingAction {
  const subject = encodeURIComponent(EMAIL_SUBJECTS[intent]);
  return { label: LABELS[intent], href: CONTACT_EMAIL ? `mailto:${CONTACT_EMAIL}?subject=${subject}` : null };
}
