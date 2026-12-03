"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AppShell } from "@/components/Layout";
import { useAuth } from "@/components/AuthProvider";
import { PlanGate } from "@/components/PlanGate";
import { useWorkspace } from "@/hooks/useWorkspace";
import { loginUrlFor } from "@/lib/return-path";

// Pages a user without any workspace can still open (e.g. to upgrade after the trial).
const NO_WORKSPACE_PATHS = ["/pricing", "/billing", "/profile", "/help"];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isLoading } = useAuth();
  const { workspaces, isLoading: workspacesLoading, error: workspacesError } = useWorkspace();
  const router = useRouter();
  const pathname = usePathname();
  // New accounts have no workspace yet: their next step is creating one.
  const needsOnboarding =
    isAuthenticated && !workspacesLoading && !workspacesError && workspaces.length === 0 &&
    !NO_WORKSPACE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  useEffect(() => {
    if (isLoading) return;
    // Keep where they were headed (e.g. a weekly report link from an email) through sign-in.
    if (!isAuthenticated) router.replace(loginUrlFor(window.location.pathname + window.location.search));
    else if (needsOnboarding) router.replace("/onboarding");
  }, [isAuthenticated, isLoading, needsOnboarding, router]);

  if (isLoading || (isAuthenticated && workspacesLoading) || needsOnboarding) return <FullScreenSpinner />;
  if (!isAuthenticated) return null;

  return (
    <AppShell>
      <PlanGate>{children}</PlanGate>
    </AppShell>
  );
}

function FullScreenSpinner() {
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}
