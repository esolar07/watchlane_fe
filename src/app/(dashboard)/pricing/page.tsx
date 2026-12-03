"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PlanPicker } from "@/components/PlanCards";
import { useBillingStatus, useManagesBilling } from "@/hooks/useBillingStatus";
import { useWorkspace } from "@/hooks/useWorkspace";
import { TRIAL_LENGTH_DAYS, formatTrialDate, type BillingStatus } from "@/lib/trial";

function trialNote(status: BillingStatus): string {
  if (status.kind === "trial") {
    const days = status.daysLeft === 1 ? "1 day" : `${status.daysLeft} days`;
    return `You have ${days} left in your free trial (ends ${formatTrialDate(status.endsAt)}). Your plan starts once it's activated.`;
  }
  if (status.kind === "trial_expired") return `Your ${TRIAL_LENGTH_DAYS}-day free trial has ended. Your data is safe; choose a plan to keep using Watchlane.`;
  if (status.kind === "paid") return "Change plans or cancel any time from Billing.";
  if (status.kind === "payment_overdue") return "Your last payment failed. Update your payment method from Billing to resume Watchlane.";
  if (status.kind === "no_plan") return "Choose a plan to activate Watchlane.";
  return "";
}

export default function PricingPage() {
  return (
    <Suspense fallback={null}>
      <PricingContent />
    </Suspense>
  );
}

function PricingContent() {
  const note = trialNote(useBillingStatus());
  const { activeWorkspace } = useWorkspace();
  const managesBilling = useManagesBilling();
  const checkoutCanceled = useSearchParams().get("checkout") === "canceled";
  const subtitle = checkoutCanceled ? <><p className="font-medium text-foreground">Checkout was cancelled. You haven&rsquo;t been charged.</p><p>{note}</p></> : note;
  if (activeWorkspace && !managesBilling) return <OwnerManagesPlanNotice workspaceName={activeWorkspace.name} />;
  return <PlanPicker title="Choose your plan" subtitle={subtitle} />;
}

function OwnerManagesPlanNotice({ workspaceName }: { workspaceName: string }) {
  return (
    <section className="mx-auto max-w-2xl space-y-2 py-16 text-center">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">The owner manages this plan</h1>
      <p className="text-muted-foreground">{workspaceName} runs on its owner&rsquo;s plan. Ask them to change it. To change your own plan, switch to a workspace you own.</p>
    </section>
  );
}
