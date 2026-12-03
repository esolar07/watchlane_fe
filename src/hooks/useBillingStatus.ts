"use client";

import { useEntitlements } from "@/hooks/useEntitlements";
import { useMe } from "@/hooks/useMe";
import { useWorkspace } from "@/hooks/useWorkspace";
import { resolveBillingStatus, type BillingStatus } from "@/lib/trial";

/**
 * Trial / plan state for the active workspace. The backend bills a workspace by its owner's plan,
 * so workspace entitlements decide; the user's own plan is the fallback only when there are no
 * workspace entitlements to go on (e.g. before a workspace exists).
 */
export function useBillingStatus(): BillingStatus {
  const { entitlements, error } = useEntitlements();
  const { activeWorkspace, isLoading: isWorkspaceLoading } = useWorkspace();
  const { user } = useMe();
  if (entitlements) {
    return resolveBillingStatus({ plan: entitlements.plan, trialEndsAt: entitlements.trialEndsAt ?? null, gracePeriodEndsAt: entitlements.gracePeriodEndsAt });
  }
  if (isWorkspaceLoading || (activeWorkspace && !error) || !user) return { kind: "loading" };
  return resolveBillingStatus({
    plan: user.currentPlan,
    trialEndsAt: user.trialEndsAt ?? null,
    trialExpired: user.trialExpired ?? false,
  });
}

/** False when the active workspace belongs to someone else: buying a plan here wouldn't change that workspace. */
export function useManagesBilling(): boolean {
  const { activeWorkspace } = useWorkspace();
  return !activeWorkspace || activeWorkspace.role === "OWNER";
}
