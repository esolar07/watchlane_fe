"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthLayout, MicrosoftLogo } from "@/components/auth/AuthLayout";
import { GmailWaitlist } from "@/components/auth/GmailWaitlist";
import { ProductPreview } from "@/components/auth/ProductPreview";
import { useAuth } from "@/components/AuthProvider";
import { getAuthUrls } from "@/services/api";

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
  const oauthError = describeOAuthError(useSearchParams().get("error"));
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const shouldRedirect = !authLoading && isAuthenticated && !oauthError;

  useEffect(() => {
    if (shouldRedirect) router.replace("/dashboard");
  }, [shouldRedirect, router]);

  if (shouldRedirect) return null;

  async function handleOutlookSignIn() {
    setError("");
    setIsLoading(true);
    try {
      const { microsoft } = await getAuthUrls();
      window.location.href = microsoft;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start sign in");
    } finally {
      setIsLoading(false);
    }
  }

  const message = error || oauthError;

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
