"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Clock, AlertTriangle, BarChart3, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthLayout, MicrosoftLogo } from "@/components/auth/AuthLayout";
import { GmailWaitlist } from "@/components/auth/GmailWaitlist";
import { useAuth } from "@/components/AuthProvider";
import { getAuthUrls } from "@/services/api";

const FEATURES: { icon: LucideIcon; label: string }[] = [
  { icon: Clock, label: "Live SLA countdowns" },
  { icon: AlertTriangle, label: "Breach & at-risk alerts" },
  { icon: BarChart3, label: "Performance visibility by rep" },
];

function FeatureList() {
  return (
    <ul className="space-y-4">
      {FEATURES.map(({ icon: Icon, label }) => (
        <li key={label} className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-sm font-medium">{label}</span>
        </li>
      ))}
    </ul>
  );
}

export default function SignupPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const shouldRedirect = !authLoading && isAuthenticated;

  useEffect(() => {
    if (shouldRedirect) router.replace("/dashboard");
  }, [shouldRedirect, router]);

  if (shouldRedirect) return null;

  async function handleMicrosoftSignUp() {
    setError("");
    setIsLoading(true);
    try {
      const { microsoft } = await getAuthUrls();
      window.location.href = microsoft;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start sign up");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Email SLA Monitoring"
      headline={<>Stop guessing.<br />Start measuring.</>}
      description="Watchlane tracks response times, surfaces SLA breaches, and shows exactly who owns every email thread — in real time."
      showcase={<FeatureList />}
    >
      <h2 className="mb-2 text-2xl font-bold tracking-tight">Create your account</h2>
      <p className="mb-8 text-sm text-muted-foreground">Sign in with your work Microsoft account</p>

      {error && (
        <div role="alert" aria-live="assertive" className="mb-6 flex items-center gap-2 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}

      <Button variant="outline" className="h-10 w-full gap-2.5 rounded-[7px] border-border-strong text-[13.5px] font-medium" disabled={isLoading} onClick={handleMicrosoftSignUp}>
        {isLoading ? (
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            Redirecting...
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <MicrosoftLogo />
            Continue with Microsoft
          </span>
        )}
      </Button>

      <p className="mt-4 text-xs text-muted-foreground">
        7-day free trial included, starting when you first sign in. No payment details needed.
      </p>
      <p className="mt-2 text-xs text-muted-foreground">We&apos;ll never post or send emails on your behalf.</p>

      <div className="mt-6">
        <GmailWaitlist source="signup" />
      </div>

      <div className="mt-8 border-t border-border pt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary underline-offset-2 hover:underline">
          Sign in
        </Link>
      </div>
    </AuthLayout>
  );
}
