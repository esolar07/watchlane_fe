// The only place that decides what a "choose a plan" button does.
// Plans are activated manually until Stripe exists; replace this with checkout / customer portal then.

export type BillingIntent = "activate" | "upgrade" | "sales";

export interface PlanChoice {
  slug: string;
  name: string;
}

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

function planRequestLabel(intent: BillingIntent, plan: PlanChoice | undefined): string {
  if (intent === "sales" || !plan) return LABELS[intent];
  return `Choose ${plan.name}`;
}

function planRequestEmail(intent: BillingIntent, plan: PlanChoice | undefined): { subject: string; body?: string } {
  if (intent === "sales" || !plan) return { subject: EMAIL_SUBJECTS[intent] };
  return {
    subject: `Activate Watchlane ${plan.name}`,
    body: `Hi, I'd like to activate the ${plan.name} plan (${plan.slug}) for my Watchlane account.`,
  };
}

/** Requests a plan. Enterprise (intent "sales") is always "Contact sales". */
export function getBillingAction(intent: BillingIntent, plan?: PlanChoice): BillingAction {
  const label = planRequestLabel(intent, plan);
  if (!CONTACT_EMAIL) return { label, href: null };
  const { subject, body } = planRequestEmail(intent, plan);
  const query = new URLSearchParams({ subject, ...(body ? { body } : {}) }).toString().replace(/\+/g, "%20");
  return { label, href: `mailto:${CONTACT_EMAIL}?${query}` };
}
