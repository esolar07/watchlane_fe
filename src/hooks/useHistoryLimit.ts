"use client";

import { useEntitlements } from "@/hooks/useEntitlements";
import { isPresetWithinHistory, type DatePresetOption } from "@/lib/date-presets";

/**
 * The plan's history window for date pickers. The server already moves startDate forward to
 * now - history_days; this keeps users from choosing a range they won't get.
 */
export function useHistoryLimit() {
  const { entitlements } = useEntitlements();
  const historyDays = entitlements ? entitlements.features.history_days : null;
  const planName = entitlements?.plan?.name;
  const lockedReason = planName && historyDays !== null
    ? `${planName} includes ${historyDays} days of history.`
    : "Choose a plan to see history.";
  return {
    isAllowed: (option: DatePresetOption) => isPresetWithinHistory(option, historyDays),
    lockedReason,
  };
}
