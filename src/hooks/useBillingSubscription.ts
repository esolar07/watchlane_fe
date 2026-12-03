"use client";

import { useEffect, useRef, useState } from "react";
import { getBillingSubscription } from "@/services/api";
import { useEntitlements } from "@/hooks/useEntitlements";
import { useMe } from "@/hooks/useMe";
import type { BillingSubscription } from "@/types/billing";

const ACTIVATION_POLL_INTERVAL_MS = 2000;
const MAX_ACTIVATION_POLLS = 15;
const LIVE_SUBSCRIPTION_STATUSES = new Set(["active", "trialing", "past_due", "unpaid"]);

export function hasLiveSubscription(billing: BillingSubscription): boolean {
  return billing.subscription !== null && LIVE_SUBSCRIPTION_STATUSES.has(billing.subscription.status);
}

/**
 * The webhook saves the subscription first, then assigns the plan and ends the trial.
 * Waiting for both keeps the app from refreshing with the old plan.
 */
export function isPlanActivated(billing: BillingSubscription): boolean {
  return hasLiveSubscription(billing) && billing.accessPermitted && billing.trialEndsAt === null;
}

interface BillingSubscriptionState {
  billing: BillingSubscription | null;
  error: string | null;
  /** Back from Stripe Checkout and still waiting for the webhook to activate the plan. */
  isActivating: boolean;
}

/**
 * Loads the user's billing state. After Checkout, Stripe's webhook (not the redirect) activates the plan,
 * so with `waitForActivation` this polls briefly until the subscription is live, then refreshes the app's plan data.
 */
export function useBillingSubscription(waitForActivation: boolean): BillingSubscriptionState {
  const [state, setState] = useState<BillingSubscriptionState>({ billing: null, error: null, isActivating: waitForActivation });
  const { refetch: refetchEntitlements } = useEntitlements();
  const { refetch: refetchMe } = useMe();
  // Refs keep the poll from restarting when these callbacks change identity after a refresh.
  const refreshPlanData = useRef(() => Promise.all([refetchEntitlements(), refetchMe()]));
  useEffect(() => {
    refreshPlanData.current = () => Promise.all([refetchEntitlements(), refetchMe()]);
  }, [refetchEntitlements, refetchMe]);

  useEffect(() => {
    let cancelled = false;
    let pollTimer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;
    async function load() {
      attempts += 1;
      const canPollAgain = waitForActivation && attempts < MAX_ACTIVATION_POLLS;
      try {
        const billing = await getBillingSubscription();
        if (cancelled) return;
        const isSettled = isPlanActivated(billing) || Boolean(billing.subscription?.paymentFailedAt);
        const stillActivating = canPollAgain && !isSettled;
        setState({ billing, error: null, isActivating: stillActivating });
        if (stillActivating) pollTimer = setTimeout(load, ACTIVATION_POLL_INTERVAL_MS);
        else if (waitForActivation) await refreshPlanData.current();
      } catch (caught) {
        if (cancelled) return;
        // One failed request shouldn't end the wait for the webhook.
        if (canPollAgain) pollTimer = setTimeout(load, ACTIVATION_POLL_INTERVAL_MS);
        else setState((previous) => ({ ...previous, error: caught instanceof Error ? caught.message : "Failed to load billing", isActivating: false }));
      }
    }
    load();
    return () => {
      cancelled = true;
      clearTimeout(pollTimer);
    };
  }, [waitForActivation]);

  return state;
}
