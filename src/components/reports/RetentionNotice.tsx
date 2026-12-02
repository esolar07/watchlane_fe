"use client";

import Link from "next/link";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEntitlements } from "@/hooks/useEntitlements";
import { daysBetween, formatDate } from "@/lib/reporting";
import type { Retention } from "@/types/reporting";

/** Shown when the plan's history window moved the start of the selected period forward. */
export function RetentionNotice({ retention }: { retention: Retention }) {
  const { entitlements } = useEntitlements();
  if (!retention.clampedByRetention || !retention.earliestAvailable) return null;
  const planDays = entitlements?.features.history_days;
  const days = typeof planDays === "number" ? planDays : daysBetween(retention.earliestAvailable, new Date().toISOString());
  return (
    <div role="status" className="flex flex-wrap items-center gap-3 rounded-lg border border-warning/25 bg-warning/8 px-4 py-3 text-sm">
      <Clock className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
      <p className="flex-1">
        Your plan includes {days} days of history; showing data from{" "}
        <span className="font-mono font-semibold">{formatDate(retention.earliestAvailable)}</span>.
      </p>
      <Button asChild size="sm" variant="outline"><Link href="/pricing">Upgrade plan</Link></Button>
    </div>
  );
}
