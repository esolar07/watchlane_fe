"use client";

import Link from "next/link";
import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { BillingErrorMessage } from "@/components/BillingNotice";
import { ApiError, type ApiErrorCode } from "@/lib/errors";
import { takeConnectingTeam } from "@/lib/mailbox-connect";

const BILLING_ERROR_CODES: ApiErrorCode[] = ["TRIAL_EXPIRED", "SUBSCRIPTION_REQUIRED", "LIMIT_REACHED", "FEATURE_NOT_AVAILABLE"];

/**
 * The OAuth callback doesn't redirect billing errors here yet (it returns raw JSON). Once it does,
 * e.g. ?error=LIMIT_REACHED&feature=mailbox_limit&limit=1, this rebuilds the error for the shared message.
 */
function readBillingError(params: URLSearchParams): ApiError | null {
  const code = params.get("error") as ApiErrorCode | null;
  if (!code || !BILLING_ERROR_CODES.includes(code)) return null;
  const limit = params.get("limit");
  const status = code === "TRIAL_EXPIRED" || code === "SUBSCRIPTION_REQUIRED" ? 402 : 403;
  return new ApiError(status, {
    error: "Mailbox not connected",
    code,
    feature: params.get("feature") ?? undefined,
    limit: limit === null ? undefined : Number(limit),
    plan: params.get("plan") ?? undefined,
  });
}

// OAuth success lands here, then opens the connected team's overview (or the Teams list).
function MailboxRedirect() {
  const router = useRouter();
  const params = useSearchParams();
  const billingError = readBillingError(params);
  const connected = params.get("connected") === "true";
  const hasBillingError = billingError !== null;
  const teamIdParam = params.get("teamId");
  useEffect(() => {
    if (hasBillingError) return;
    const teamId = teamIdParam ?? takeConnectingTeam();
    if (connected) toast.success("Mailbox connected", { id: "mailbox-connected" });
    router.replace(teamId ? `/teams/${teamId}/operational` : "/teams");
  }, [hasBillingError, connected, router, teamIdParam]);
  if (billingError) {
    return (
      <div className="w-full max-w-lg space-y-4">
        <h1 className="text-lg font-semibold">Mailbox not connected</h1>
        <BillingErrorMessage error={billingError} />
        <Link href="/teams" className="text-sm text-muted-foreground underline-offset-4 hover:underline">Back to teams</Link>
      </div>
    );
  }
  return <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />;
}

export default function MailboxPage() {
  return (
    <div className="flex items-center justify-center py-24">
      <Suspense fallback={null}>
        <MailboxRedirect />
      </Suspense>
    </div>
  );
}
