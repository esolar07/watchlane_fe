"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlanCards } from "@/components/PlanCards";
import { usePlans } from "@/hooks/usePlans";
import { useEntitlements } from "@/hooks/useEntitlements";
import { useBillingStatus } from "@/hooks/useBillingStatus";
import { BOOLEAN_FEATURE_ORDER, LIMIT_FEATURE_ORDER, comparisonCell, comparisonLabel } from "@/lib/plans";
import { TRIAL_LENGTH_DAYS, formatTrialDate, type BillingStatus } from "@/lib/trial";
import { cn } from "@/lib/utils";
import type { Plan } from "@/types/plan";

const COMPARISON_KEYS = [...LIMIT_FEATURE_ORDER, ...BOOLEAN_FEATURE_ORDER];

function trialNote(status: BillingStatus): string {
  if (status.kind === "trial") return `You're on the ${TRIAL_LENGTH_DAYS}-day free trial of Starter until ${formatTrialDate(status.endsAt)}.`;
  if (status.kind === "trial_expired") return `Your ${TRIAL_LENGTH_DAYS}-day free trial has ended. Your data is safe; choose a plan to keep using Watchlane.`;
  if (status.kind === "paid") return "";
  return `${TRIAL_LENGTH_DAYS}-day free trial included.`;
}

export default function PricingPage() {
  const { plans, isLoading, error } = usePlans();
  const { entitlements } = useEntitlements();
  const note = trialNote(useBillingStatus());

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Plans</h1>
        <p className="text-sm text-muted-foreground">
          Billed monthly. Plans are activated by the Watchlane team.
        </p>
        {note && <p className="text-sm font-medium">{note}</p>}
      </div>
      <PlanCards />
      {!isLoading && !error && <ComparisonTable plans={plans} currentSlug={entitlements?.plan?.slug} />}
    </div>
  );
}

function ComparisonTable({ plans, currentSlug }: { plans: Plan[]; currentSlug: string | undefined }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Compare plans</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="py-2 pr-4 font-medium text-muted-foreground">Feature</th>
              {plans.map((plan) => (
                <th key={plan.id} className={cn("py-2 pr-4 font-semibold", plan.slug === currentSlug && "text-primary")}>
                  {plan.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARISON_KEYS.map((key) => (
              <tr key={key} className="border-b last:border-0">
                <td className="py-2 pr-4 text-muted-foreground">{comparisonLabel(key)}</td>
                {plans.map((plan) => (
                  <td key={plan.id} className="py-2 pr-4">{comparisonCell(plan, key)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
