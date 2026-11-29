"use client";

import { Badge } from "@/components/ui/badge";
import { useEntitlements } from "@/hooks/useEntitlements";
import type { LimitFeatureKey } from "@/types/entitlements";
import type { Entitlements } from "@/types/entitlements";

interface LimitBadgeProps {
  feature: LimitFeatureKey;
  current?: number;
  label?: string;
}

function readUsageFor(entitlements: Entitlements, feature: LimitFeatureKey): number {
  if (feature === "mailbox_limit") return entitlements.usage.mailboxes_used;
  if (feature === "team_limit") return entitlements.usage.teams_used;
  if (feature === "workspace_limit") return entitlements.usage.workspaces_used;
  return 0;
}

// History is an allowance, not something "used", so it shows as a duration.
function formatLimitValue(feature: LimitFeatureKey, limit: number | null, usedCount: number): string {
  if (feature === "history_days") return limit === null ? "Unlimited" : `${limit} days`;
  return limit === null ? `${usedCount} / Unlimited` : `${usedCount} / ${limit}`;
}

export function LimitBadge({ feature, current, label }: LimitBadgeProps) {
  const { entitlements } = useEntitlements();
  if (!entitlements) return null;
  const limit = entitlements.features[feature];
  const usedCount = current ?? readUsageFor(entitlements, feature);
  const valueLabel = formatLimitValue(feature, limit, usedCount);
  return (
    <Badge variant="outline" className="text-xs font-medium">
      {label ? `${label}: ${valueLabel}` : valueLabel}
    </Badge>
  );
}
