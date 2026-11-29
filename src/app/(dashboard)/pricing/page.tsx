"use client";

import { Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BillingActionButton } from "@/components/BillingNotice";
import { usePlans } from "@/hooks/usePlans";
import { useEntitlements } from "@/hooks/useEntitlements";
import {
  BOOLEAN_FEATURE_ORDER,
  ENTERPRISE_PLAN_SLUG,
  LIMIT_FEATURE_ORDER,
  comparisonCell,
  comparisonLabel,
  formatPlanPrice,
  planFeatureLines,
} from "@/lib/plans";
import { cn } from "@/lib/utils";
import type { BillingIntent } from "@/lib/billing-action";
import type { Plan } from "@/types/plan";

const COMPARISON_KEYS = [...LIMIT_FEATURE_ORDER, ...BOOLEAN_FEATURE_ORDER];

export default function PricingPage() {
  const { plans, isLoading, error } = usePlans();
  const { entitlements } = useEntitlements();
  const currentSlug = entitlements?.plan?.slug;
  const intent: BillingIntent = entitlements?.plan ? "upgrade" : "activate";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Plans</h1>
        <p className="text-sm text-muted-foreground">
          Billed monthly. Plans are activated by the Watchlane team.
        </p>
      </div>
      {isLoading ? (
        <div className="flex justify-center py-24">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      ) : error ? (
        <p role="alert" className="text-sm text-destructive">{error}</p>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {plans.map((plan) => (
              <PlanCard key={plan.id} plan={plan} isCurrent={plan.slug === currentSlug} intent={intent} />
            ))}
          </div>
          <ComparisonTable plans={plans} currentSlug={currentSlug} />
        </>
      )}
    </div>
  );
}

function PlanCard({ plan, isCurrent, intent }: { plan: Plan; isCurrent: boolean; intent: BillingIntent }) {
  const isEnterprise = plan.slug === ENTERPRISE_PLAN_SLUG;
  return (
    <Card className={cn("flex flex-col", isCurrent && "border-primary ring-1 ring-primary")}>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>{plan.name}</CardTitle>
          {isCurrent && <Badge>Current plan</Badge>}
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
        {!isCurrent && <BillingActionButton intent={isEnterprise ? "sales" : intent} variant={isEnterprise ? "outline" : "default"} />}
      </CardContent>
    </Card>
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
