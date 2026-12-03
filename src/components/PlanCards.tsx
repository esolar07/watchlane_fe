"use client";

import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { BillingActionButton } from "@/components/BillingNotice";
import { usePlans } from "@/hooks/usePlans";
import { useBillingStatus } from "@/hooks/useBillingStatus";
import { useEntitlements } from "@/hooks/useEntitlements";
import { ENTERPRISE_PLAN_SLUG, planBadge, planFeatureLines, planPriceParts, visiblePlans } from "@/lib/plans";
import { cn } from "@/lib/utils";
import type { BillingIntent } from "@/lib/billing-action";
import type { Plan } from "@/types/plan";

interface PlanPickerProps {
  title: string;
  subtitle?: ReactNode;
}

/** "Choose your plan" header, plan cards from GET /api/plans, and footer. Used by pricing and the upgrade screen. */
export function PlanPicker({ title, subtitle }: PlanPickerProps) {
  return (
    <section className="mx-auto max-w-7xl space-y-10 py-6">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        {subtitle && <div className="text-muted-foreground">{subtitle}</div>}
      </div>
      <PlanCards />
      <p className="text-center text-sm text-muted-foreground">
        Billed monthly · Prices in USD · Secure checkout by Stripe · Cancel any time
      </p>
    </section>
  );
}

function PlanCards() {
  const { plans, isLoading, error } = usePlans();
  const { entitlements } = useEntitlements();
  const status = useBillingStatus();
  const currentSlug = entitlements?.plan?.slug;
  const shown = visiblePlans(plans, currentSlug);

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }
  if (error) return <p role="alert" className="text-center text-sm text-destructive">{error}</p>;

  return (
    <div className={cn("grid gap-5 md:grid-cols-2", shown.length >= 4 ? "xl:grid-cols-4" : "lg:grid-cols-3")}>
      {shown.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          isCurrent={plan.slug === currentSlug}
          isTrial={status.kind === "trial"}
          intent={status.kind === "paid" ? "upgrade" : "activate"}
        />
      ))}
    </div>
  );
}

interface PlanCardProps {
  plan: Plan;
  isCurrent: boolean;
  /** On the trial, the current (Starter) card still offers activation so the user can keep it. */
  isTrial: boolean;
  intent: BillingIntent;
}

function PlanCard({ plan, isCurrent, isTrial, intent }: PlanCardProps) {
  const isEnterprise = plan.slug === ENTERPRISE_PLAN_SLUG;
  const badge = planBadge(plan.slug);
  const highlighted = Boolean(badge);
  const { amount, suffix } = planPriceParts(plan.monthlyPriceCents);
  const showAction = !isCurrent || isTrial;
  return (
    <div
      className={cn(
        "flex flex-col rounded-xl border bg-card p-7 text-card-foreground",
        highlighted && "border-primary shadow-[0_0_0_1px_var(--color-primary),0_0_32px_-8px_var(--color-primary)]",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold">{plan.name}</h2>
        <div className="flex shrink-0 gap-1.5">
          {isCurrent && <Badge variant="outline">{isTrial ? "Free trial" : "Current plan"}</Badge>}
          {badge && <Badge className="bg-primary/15 text-primary hover:bg-primary/15">{badge}</Badge>}
        </div>
      </div>
      {plan.description && <p className="mt-1.5 text-sm text-muted-foreground">{plan.description}</p>}
      <p className="mt-8 flex items-baseline gap-1.5">
        <span className="text-5xl font-bold tracking-tight">{amount}</span>
        {suffix && <span className="text-muted-foreground">{suffix}</span>}
      </p>
      <ul className="mt-8 flex-1 space-y-3.5">
        {planFeatureLines(plan).map((line) => (
          <li key={line} className="flex items-start gap-3">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{line}</span>
          </li>
        ))}
      </ul>
      <div className="mt-10">
        {showAction ? (
          <BillingActionButton
            intent={isEnterprise ? "sales" : intent}
            plan={{ slug: plan.slug, name: plan.name }}
            variant={highlighted ? "default" : "outline"}
          />
        ) : (
          <p className="py-2 text-center text-sm text-muted-foreground">Your current plan</p>
        )}
      </div>
    </div>
  );
}
