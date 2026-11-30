"use client";

import { PlanPicker } from "@/components/PlanCards";
import { useBillingStatus } from "@/hooks/useBillingStatus";
import { TRIAL_LENGTH_DAYS, formatTrialDate, type BillingStatus } from "@/lib/trial";

function trialNote(status: BillingStatus): string {
  if (status.kind === "trial") {
    const days = status.daysLeft === 1 ? "1 day" : `${status.daysLeft} days`;
    return `You have ${days} left in your free trial (ends ${formatTrialDate(status.endsAt)}). Your plan starts once it's activated.`;
  }
  if (status.kind === "trial_expired") return `Your ${TRIAL_LENGTH_DAYS}-day free trial has ended. Your data is safe; choose a plan to keep using Watchlane.`;
  if (status.kind === "paid") return "Change plans any time. The Watchlane team will switch you over.";
  if (status.kind === "no_plan") return "Choose a plan to activate Watchlane.";
  return "";
}

export default function PricingPage() {
  const note = trialNote(useBillingStatus());
  return <PlanPicker title="Choose your plan" subtitle={note} />;
}
