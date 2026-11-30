import { decodeFeatureValue, humanizeFeatureKey, type Plan } from "@/types/plan";
import type { BooleanFeatureKey, FeatureKey, LimitFeatureKey } from "@/types/entitlements";

/** Hidden plan for former Free users. Never returned by GET /api/plans. */
export const LEGACY_PLAN_SLUG = "legacy_free";
export const ENTERPRISE_PLAN_SLUG = "enterprise";

export const LIMIT_FEATURE_ORDER: LimitFeatureKey[] = [
  "workspace_limit",
  "mailbox_limit",
  "team_limit",
  "history_days",
];
export const BOOLEAN_FEATURE_ORDER: BooleanFeatureKey[] = [
  "weekly_reports",
  "folder_monitoring",
  "priority_support",
];

interface PlanCopy {
  /** Marketing lines that can't be derived from `features`. */
  extras: string[];
  /** Enterprise limits are contractual, so its card doesn't list the raw limits. */
  hideLimits?: boolean;
  /** Card ribbon, e.g. "Most popular"; the card is also visually emphasized. */
  badge?: string;
}

const PLAN_COPY: Record<string, PlanCopy> = {
  starter: { extras: ["Core SLA monitoring"] },
  pro: { extras: [], badge: "Most popular" },
  enterprise: {
    extras: ["Custom commercial agreement", "Unlimited workspaces and mailboxes, subject to contract"],
    hideLimits: true,
  },
};

const LIMIT_UNITS: Record<Exclude<LimitFeatureKey, "history_days">, [string, string]> = {
  workspace_limit: ["workspace", "workspaces"],
  mailbox_limit: ["mailbox", "mailboxes"],
  team_limit: ["team", "teams"],
};

export function formatPlanPrice(monthlyPriceCents: number | null): string {
  if (monthlyPriceCents === null) return "Custom pricing";
  const dollars = monthlyPriceCents / 100;
  return `$${Number.isInteger(dollars) ? dollars : dollars.toFixed(2)}/month`;
}

/** Large price + small suffix for cards: { amount: "$24", suffix: "/ month" } or { amount: "Custom" }. */
export function planPriceParts(monthlyPriceCents: number | null): { amount: string; suffix: string | null } {
  if (monthlyPriceCents === null) return { amount: "Custom", suffix: null };
  const dollars = monthlyPriceCents / 100;
  return { amount: `$${Number.isInteger(dollars) ? dollars : dollars.toFixed(2)}`, suffix: "/ month" };
}

export function planBadge(slug: string): string | undefined {
  return PLAN_COPY[slug]?.badge;
}

export function findPlan(plans: Plan[], slug: string | undefined): Plan | undefined {
  return plans.find((plan) => plan.slug === slug);
}

function readPlanFeature(plan: Plan, key: FeatureKey): number | boolean | null | undefined {
  const row = plan.features.find((feature) => feature.key === key);
  return row ? decodeFeatureValue(key, row.value) : undefined;
}

/** "1 mailbox", "5 mailboxes", "30 days of history". */
export function countWithUnit(key: LimitFeatureKey, count: number): string {
  if (key === "history_days") return `${count} days of history`;
  const [singular, plural] = LIMIT_UNITS[key];
  return `${count} ${count === 1 ? singular : plural}`;
}

function describeLimit(key: LimitFeatureKey, limit: number | null): string {
  if (key === "history_days") return limit === null ? "Unlimited history" : `${limit}-day history`;
  if (limit === null) return `Unlimited ${LIMIT_UNITS[key][1]}`;
  if (limit === 1 || key === "workspace_limit") return countWithUnit(key, limit);
  return `Up to ${countWithUnit(key, limit)}`;
}

function limitLines(plan: Plan): string[] {
  return LIMIT_FEATURE_ORDER.flatMap((key) => {
    const value = readPlanFeature(plan, key);
    return value === undefined ? [] : [describeLimit(key, value as number | null)];
  });
}

/** Card bullet points, generated from the plan's features plus the slug's marketing extras. */
export function planFeatureLines(plan: Plan): string[] {
  const copy = PLAN_COPY[plan.slug];
  const booleans = BOOLEAN_FEATURE_ORDER.filter((key) => readPlanFeature(plan, key) === true);
  return [
    ...(copy?.hideLimits ? [] : limitLines(plan)),
    ...(copy?.extras ?? []),
    ...booleans.map(humanizeFeatureKey),
  ];
}

export function comparisonLabel(key: FeatureKey): string {
  return key === "mailbox_limit" ? "Mailboxes per workspace" : humanizeFeatureKey(key);
}

export function comparisonCell(plan: Plan, key: FeatureKey): string {
  const value = readPlanFeature(plan, key);
  if (value === undefined || value === false) return "—";
  if (value === true) return "Included";
  return value === null ? "Unlimited" : String(value);
}
