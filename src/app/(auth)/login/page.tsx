"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthLayout, MicrosoftLogo } from "@/components/auth/AuthLayout";
import { GmailWaitlist } from "@/components/auth/GmailWaitlist";
import { ProductPreview } from "@/components/auth/ProductPreview";
import { useAuth } from "@/components/AuthProvider";
import { Logo } from "@/components/Logo";
import { getAuthUrls } from "@/services/api";
import { isSafeReturnPath, isWeeklyReportPath, rememberReturnPath } from "@/lib/return-path";

// OAuth failures redirect here as /login?error=<reason>; searchParams.get() returns it URL-decoded.
function describeOAuthError(reason: string | null): string {
  return reason ? `Microsoft sign-in or mailbox connection failed: ${reason}` : "";
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const searchParams = useSearchParams();
  const oauthError = describeOAuthError(searchParams.get("error"));
  const nextParam = searchParams.get("next");
  const returnTo = isSafeReturnPath(nextParam) ? nextParam : null;
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const shouldRedirect = !authLoading && isAuthenticated && !oauthError;

  useEffect(() => {
    if (shouldRedirect) router.replace(returnTo ?? "/dashboard");
  }, [shouldRedirect, router, returnTo]);

  if (shouldRedirect) return null;

  async function handleOutlookSignIn() {
    setError("");
    setIsLoading(true);
    try {
      const { microsoft } = await getAuthUrls();
      // The callback lands on "/", which sends the user on to this path.
      rememberReturnPath(returnTo);
      window.location.href = microsoft;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start sign in");
    } finally {
      setIsLoading(false);
    }
  }

  const message = error || oauthError;

  if (isWeeklyReportPath(returnTo)) {
    return <ReportSignIn message={message} isLoading={isLoading} onSignIn={handleOutlookSignIn} />;
  }

  return (
    <AuthLayout
      headline="Never miss a customer email again."
      description="Real-time inbox SLA visibility for customer-facing teams."
      showcase={<ProductPreview />}
    >
      <h2 className="mb-2 text-2xl font-bold tracking-tight">Welcome back</h2>
      <p className="mb-8 text-sm text-muted-foreground">Sign in with your Outlook account to continue</p>

      {message && (
        <div role="alert" aria-live="assertive" className="mb-6 flex items-start gap-2 break-words rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {message}
        </div>
      )}

      {isAuthenticated && oauthError && (
        <Button asChild variant="outline" className="mb-3 w-full">
          <Link href="/teams">Back to teams</Link>
        </Button>
      )}

      <Button variant="outline" className="h-10 w-full gap-2.5 rounded-[7px] border-border-strong text-[13.5px] font-medium" disabled={isLoading} onClick={handleOutlookSignIn}>
        {isLoading ? (
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            Redirecting...
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <MicrosoftLogo />
            Sign in with Outlook
          </span>
        )}
      </Button>

      <div className="mt-6">
        <GmailWaitlist source="login" />
      </div>

      <div className="mt-8 border-t border-border pt-6 text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="font-medium text-primary underline-offset-2 hover:underline">
          Create one
        </Link>
      </div>
    </AuthLayout>
  );
}

/**
 * Sign-in for a weekly report link from an email. The report's period and workspace aren't shown:
 * the API only returns them to signed-in users.
 */
function ReportSignIn({ message, isLoading, onSignIn }: { message: string; isLoading: boolean; onSignIn: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-background px-4 py-12">
      <Logo height={30} priority />
      <div className="w-full max-w-md space-y-6 rounded-xl border bg-card p-8 text-card-foreground">
        <div className="flex items-center gap-3 rounded-lg border bg-surface-nested px-4 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/12">
            <Mail className="h-4 w-4 text-primary" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium">Weekly report</p>
            <p className="text-xs text-muted-foreground">Shared from Watchlane</p>
          </div>
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold tracking-tight">Sign in to view this report</h1>
          <p className="text-sm text-muted-foreground">You&apos;ll go straight to the report after signing in.</p>
        </div>
        {message && (
          <div role="alert" aria-live="assertive" className="flex items-start gap-2 break-words rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {message}
          </div>
        )}
        <Button className="h-10 w-full gap-2.5" disabled={isLoading} onClick={onSignIn}>
          {isLoading ? "Redirecting…" : <><MicrosoftLogo />Continue with Microsoft</>}
        </Button>
      </div>
    </main>
  );
}
