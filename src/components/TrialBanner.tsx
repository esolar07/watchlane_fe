"use client";

import Link from "next/link";
import { useState } from "react";
import { Clock, X } from "lucide-react";
import { TRIAL_URGENT_DAYS, trialDaysLeftLabel } from "@/lib/trial";
import { cn } from "@/lib/utils";

const DISMISS_KEY = "watchlane:trial-banner-dismissed";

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
    // Storage blocked: the banner just stays hidden until reload.
  }
}

/** "Free trial: N days left · Upgrade". Dismissible per browser session; louder in the last days. */
export function TrialBanner({ daysLeft }: { daysLeft: number }) {
  const [dismissed, setDismissed] = useState(readDismissed);
  if (dismissed) return null;
  const urgent = daysLeft <= TRIAL_URGENT_DAYS;

  function dismiss() {
    writeDismissed();
    setDismissed(true);
  }

  return (
    <div
      role="status"
      className={cn(
        "mb-6 flex items-center gap-2 rounded-md border px-4 py-2 text-sm",
        urgent
          ? "border-amber-400 bg-amber-100 font-medium text-amber-950 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-100"
          : "bg-muted/40 text-muted-foreground",
      )}
    >
      <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="flex-1">
        Free trial: {trialDaysLeftLabel(daysLeft)}
        {" · "}
        <Link href="/pricing" className="font-medium text-primary underline-offset-4 hover:underline">
          Upgrade
        </Link>
      </span>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss trial banner"
        className="rounded p-1 opacity-70 hover:bg-foreground/10 hover:opacity-100"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
