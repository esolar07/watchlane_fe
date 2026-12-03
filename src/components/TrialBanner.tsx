"use client";

import Link from "next/link";
import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBillingStatus, useManagesBilling } from "@/hooks/useBillingStatus";
import { TRIAL_URGENT_DAYS, trialDaysLeftLabel } from "@/lib/trial";
import { cn } from "@/lib/utils";

const DISMISS_KEY = "watchlane:trial-banner-dismissed";

/** Height of the bar; the app shell offsets the sidebar, top nav and content by this. */
export const TRIAL_BAR_HEIGHT = "2.75rem";

function readDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function writeDismissed(): void {
  try {
    window.sessionStorage.setItem(DISMISS_KEY, "1");
  } catch {
    // Storage blocked: the bar stays hidden until reload.
  }
}

/** Whether the trial bar shows (on trial, not dismissed this session) and how many days are left. */
export function useTrialBar() {
  const status = useBillingStatus();
  const [dismissed, setDismissed] = useState(readDismissed);
  const daysLeft = status.kind === "trial" ? status.daysLeft : null;
  function dismiss() {
    writeDismissed();
    setDismissed(true);
  }
  return { visible: daysLeft !== null && !dismissed, daysLeft: daysLeft ?? 0, dismiss };
}

/** Full-width bar above the app: "Free trial · N days left [Choose a plan]". Louder in the last days. */
export function TrialBanner({ daysLeft, onDismiss }: { daysLeft: number; onDismiss: () => void }) {
  const urgent = daysLeft <= TRIAL_URGENT_DAYS;
  const managesBilling = useManagesBilling();
  return (
    <div
      role="status"
      style={{ height: TRIAL_BAR_HEIGHT }}
      className={cn(
        "fixed inset-x-0 top-0 z-40 flex items-center justify-center gap-3 border-b px-10 text-sm",
        urgent
          ? "border-warning/40 bg-warning/12 text-foreground"
          : "border-primary/20 bg-primary/10 text-foreground backdrop-blur-sm",
      )}
    >
      <span className="truncate">
        <span className="font-medium">Free trial</span>
        <span className="mx-1.5 opacity-60" aria-hidden="true">·</span>
        <span className="font-mono font-semibold">{trialDaysLeftLabel(daysLeft)}</span>
      </span>
      {managesBilling && (
        <Button asChild size="sm" className="h-7 shrink-0 px-3 text-xs font-semibold">
          <Link href="/pricing">Choose a plan</Link>
        </Button>
      )}
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Hide trial banner for this session"
        className="absolute right-3 rounded p-1 opacity-60 hover:bg-foreground/10 hover:opacity-100"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
