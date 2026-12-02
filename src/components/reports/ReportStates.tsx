"use client";

import Link from "next/link";
import { AlertOctagon, Lock, SearchX, TrendingUp, type LucideIcon } from "lucide-react";
import { BillingErrorMessage, describeBillingError } from "@/components/BillingNotice";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { isNotFoundError, isPermissionError } from "@/lib/errors";

export function ReportLoading({ label = "Loading report" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex items-center justify-center py-24">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

export function ReportEmpty({ icon: Icon, title, description, action }: {
  icon: LucideIcon;
  title: string;
  description: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Icon className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
        </div>
        <h2 className="text-sm font-medium">{title}</h2>
        <p className="max-w-md text-sm text-muted-foreground">{description}</p>
        {action}
      </CardContent>
    </Card>
  );
}

/**
 * Any failed report request. 404 → notFound text (missing and no-access look the same on purpose);
 * 402 / plan 403 → the shared billing callout; role 403 → a permission message; else the error + retry.
 */
export function ReportError({ error, notFound, onRetry }: {
  error: unknown;
  notFound: string;
  onRetry?: () => void;
}) {
  if (isNotFoundError(error)) {
    return (
      <ReportEmpty
        icon={SearchX}
        title={notFound}
        description="It may have been removed, or it belongs to a team you're not part of."
        action={<Button asChild variant="outline" size="sm"><Link href="/reports">Back to reports</Link></Button>}
      />
    );
  }
  if (describeBillingError(error, "current")) {
    return (
      <Card>
        <CardContent className="py-6"><BillingErrorMessage error={error} /></CardContent>
      </Card>
    );
  }
  if (isPermissionError(error)) {
    return <ReportEmpty icon={Lock} title="You don't have access to this" description="Ask a workspace owner or admin if you need it." />;
  }
  const message = error instanceof Error ? error.message : "Something went wrong loading this report.";
  return (
    <Card className="border-destructive/30 bg-destructive/5">
      <CardContent className="flex flex-wrap items-center gap-3 py-6">
        <AlertOctagon className="h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
        <p role="alert" className="flex-1 text-sm text-destructive">{message}</p>
        {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>}
      </CardContent>
    </Card>
  );
}

/** Stands in for a Pro-only section on Starter. */
export function UpgradePrompt({ title, description, icon: Icon = TrendingUp }: {
  title: string;
  description: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card/40 px-6 py-14 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/12">
        <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
      </div>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="max-w-lg text-sm text-muted-foreground">{description}</p>
      <Button asChild size="sm" className="mt-1"><Link href="/pricing">Upgrade plan</Link></Button>
    </div>
  );
}
