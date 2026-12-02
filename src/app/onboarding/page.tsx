"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Building2, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BillingErrorMessage } from "@/components/BillingNotice";
import { useAuth } from "@/components/AuthProvider";
import { useWorkspace } from "@/hooks/useWorkspace";
import { createWorkspaceWithFirstTeam } from "@/lib/workspace/create";
import { trackSignupConversion } from "@/lib/analytics";

export default function OnboardingPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { workspaces, isLoading: workspacesLoading, selectWorkspace, refetch } = useWorkspace();
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const ready = !authLoading && !workspacesLoading;
  const alreadyHasWorkspace = workspaces.length > 0;

  useEffect(() => {
    if (!ready || submitting) return;
    if (!user) router.replace("/login");
    else if (alreadyHasWorkspace) router.replace("/dashboard");
  }, [ready, submitting, user, alreadyHasWorkspace, router]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setSubmitting(true);
    setError(null);
    try {
      await createWorkspaceWithFirstTeam(trimmed, selectWorkspace);
      trackSignupConversion();
      await refetch();
      router.replace("/dashboard");
    } catch (caught) {
      setError(caught ?? "Couldn't create your organization. Please try again.");
      // If the workspace was created but the team wasn't, Teams lets them add one.
      await refetch();
      setSubmitting(false);
    }
  }

  if (!ready || !user || (alreadyHasWorkspace && !submitting && !error)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Building2 className="h-6 w-6" aria-hidden="true" />
        </div>

        <h1 className="mb-3 text-3xl font-bold tracking-tight">Create your organization</h1>
        <p className="mb-8 leading-relaxed text-muted-foreground">
          An organization holds your mailboxes, team members and monitoring rules. You&apos;ll connect your first mailbox next.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-2">
            <Label htmlFor="organization-name" className="text-muted-foreground">Organization name</Label>
            <Input
              id="organization-name"
              value={name}
              onChange={(changeEvent) => setName(changeEvent.target.value)}
              placeholder="e.g. Acme Inc"
              autoFocus
              autoComplete="organization"
              disabled={submitting}
              className="h-11"
              aria-describedby="organization-name-hint"
            />
            <p id="organization-name-hint" className="text-sm text-muted-foreground">
              Usually your company or team name. You can rename it later in Settings.
            </p>
          </div>

          <BillingErrorMessage error={error} />

          <Button type="submit" className="h-11 w-full text-sm font-medium" disabled={submitting || !name.trim()}>
            {submitting ? "Creating…" : (
              <>
                Create organization
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </Button>
        </form>

        <p className="mt-8 text-center text-sm text-muted-foreground">
          Were you invited to an existing organization? Open the invite link from your email.
        </p>
      </div>
    </main>
  );
}
