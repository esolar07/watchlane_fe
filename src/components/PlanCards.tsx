"use client";

import { Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BillingActionButton } from "@/components/BillingNotice";
import { usePlans } from "@/hooks/usePlans";
import { useBillingStatus } from "@/hooks/useBillingStatus";
import { useEntitlements } from "@/hooks/useEntitlements";
import { ENTERPRISE_PLAN_SLUG, formatPlanPrice, planFeatureLines } from "@/lib/plans";
import { cn } from "@/lib/utils";
import type { BillingIntent } from "@/lib/billing-action";
import type { Plan } from "@/types/plan";

/** Plan cards from GET /api/plans, with each card's request action. Used by pricing and the upgrade screen. */
export function PlanCards() {
  const { plans, isLoading, error } = usePlans();
  const { entitlements } = useEntitlements();
  const status = useBillingStatus();
  const currentSlug = entitlements?.plan?.slug;
  const isPaid = status.kind === "paid";

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }
  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>;

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {plans.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          isCurrent={plan.slug === currentSlug}
          isTrial={status.kind === "trial"}
          intent={isPaid ? "upgrade" : "activate"}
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
  const showAction = !isCurrent || isTrial;
  return (
    <Card className={cn("flex flex-col", isCurrent && "border-primary ring-1 ring-primary")}>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>{plan.name}</CardTitle>
          {isCurrent && <Badge>{isTrial ? "Free trial" : "Current plan"}</Badge>}
        </div>
        <p className="text-2xl font-bold">{formatPlanPrice(plan.monthlyPriceCents)}</p>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-6">
        <ul className="flex-1 space-y-2 text-sm">
          {planFeatureLines(plan).map((line) => (
            <li key={line} className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
        {showAction && (
          <BillingActionButton
            intent={isEnterprise ? "sales" : intent}
            plan={{ slug: plan.slug, name: plan.name }}
            variant={isEnterprise ? "outline" : "default"}
          />
        )}
      </CardContent>
    </Card>
  );
}
