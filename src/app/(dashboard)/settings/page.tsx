"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Lock, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MicrosoftLogo } from "@/components/auth/AuthLayout";
import { CreateWorkspaceDialog, useWorkspaceAllowance } from "@/components/WorkspaceSwitcher";
import { useEntitlements } from "@/hooks/useEntitlements";
import { useMe } from "@/hooks/useMe";
import { usePlans } from "@/hooks/usePlans";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useWorkspacesOverview, workspaceViewPath, type WorkspaceOverview } from "@/hooks/useWorkspacesOverview";
import { findPlan, planHasFeature, planLimit, BOOLEAN_FEATURE_ORDER } from "@/lib/plans";
import { formatTrialDate, resolveBillingStatus, trialDaysLeftLabel, type BillingStatus } from "@/lib/trial";
import { cn } from "@/lib/utils";
import { humanizeFeatureKey, type Plan } from "@/types/plan";
import type { WorkspaceRole } from "@/types/workspace";

const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

function Section({ title, description, action, children }: {
  title: string;
  description: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-lg border bg-card text-card-foreground">
      <header className="flex items-start justify-between gap-4 border-b px-4 py-3.5">
        <div>
          <h2 className="text-[13px] font-semibold tracking-[-0.01em]">{title}</h2>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  const { user } = useMe();
  const { workspaces, activeWorkspace } = useWorkspace();
  const { entitlements } = useEntitlements();
  const { plans } = usePlans();
  const { overviews } = useWorkspacesOverview();
  if (!user) return null;

  // Settings is account-level: the user's own plan, which applies to every workspace they own.
  const status = resolveBillingStatus({
    plan: user.currentPlan,
    trialEndsAt: user.trialEndsAt ?? null,
    trialExpired: user.trialExpired ?? false,
    // /api/me keeps the plan after a payment grace period ends; the owner's entitlements carry the date.
    gracePeriodEndsAt: activeWorkspace?.role === "OWNER" ? entitlements?.gracePeriodEndsAt : null,
  });
  const plan = findPlan(plans, user.currentPlan?.slug);
  const owned = overviews.filter((overview) => overview.workspace.ownerUserId === user.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-[21px] font-semibold tracking-[-0.02em]">Settings</h1>
        <p className="text-muted-foreground">Your account, plan and usage across all organizations.</p>
      </div>
      <AccountSection name={user.name} email={user.email} />
      <PlanSection status={status} planName={user.currentPlan?.name} plan={plan} owned={owned} ownedCount={workspaces.filter((w) => w.ownerUserId === user.id).length} />
      <OrganizationsSection overviews={overviews} />
      <FeaturesSection plan={plan} />
      <DangerZone />
    </div>
  );
}

function AccountSection({ name, email }: { name: string | null; email: string }) {
  const display = name || email;
  return (
    <Section title="Account" description="How you sign in to Watchlane.">
      <div className="flex flex-wrap items-center gap-4 px-6 py-5">
        <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/12 text-lg font-semibold text-primary">
          {display.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{display}</p>
          <p className="truncate font-mono text-sm text-muted-foreground">{email}</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border bg-muted px-3 py-1 text-sm">
          <MicrosoftLogo />
          Microsoft
        </span>
        <Button asChild variant="outline">
          <Link href="/profile">Edit profile</Link>
        </Button>
      </div>
    </Section>
  );
}

function trialLine(status: BillingStatus): string | null {
  if (status.kind !== "trial") return null;
  return `Ends ${formatTrialDate(status.endsAt)} · ${trialDaysLeftLabel(status.daysLeft)}`;
}

function planFooter(status: BillingStatus): string {
  if (status.kind === "trial") return "Choose a plan before your trial ends to keep using Watchlane.";
  if (status.kind === "trial_expired") return "Your free trial has ended. Your data is safe; choose a plan to keep using Watchlane.";
  if (status.kind === "no_plan") return "Choose a plan to activate Watchlane.";
  if (status.kind === "payment_overdue") return "Your last payment failed. Update your payment method from Billing to resume Watchlane.";
  return "Need more room?";
}

/** Per-workspace limits add up across the workspaces the user owns. */
function accountCapacity(limit: number | null | undefined, ownedCount: number): number | null | undefined {
  if (limit === null || limit === undefined) return limit;
  return limit * Math.max(ownedCount, 1);
}

function PlanSection({ status, planName, plan, owned, ownedCount }: {
  status: BillingStatus;
  planName: string | undefined;
  plan: Plan | undefined;
  owned: WorkspaceOverview[];
  ownedCount: number;
}) {
  const hasPlan = status.kind === "trial" || status.kind === "paid";
  const mailboxLimit = plan ? planLimit(plan, "mailbox_limit") : undefined;
  const teamLimit = plan ? planLimit(plan, "team_limit") : undefined;
  const historyDays = plan ? planLimit(plan, "history_days") : undefined;
  const mailboxesUsed = owned.reduce((sum, overview) => sum + (overview.mailboxes ?? 0), 0);
  const teamsUsed = owned.reduce((sum, overview) => sum + overview.teams.length, 0);
  const trial = trialLine(status);

  return (
    <Section
      title="Plan"
      description="Applies to every organization on this account."
      action={
        <div className="flex flex-wrap justify-end gap-2">
          <Button asChild variant="outline"><Link href="/billing">Billing</Link></Button>
          {status.kind !== "paid" && status.kind !== "payment_overdue" && <Button asChild><Link href="/pricing">Upgrade</Link></Button>}
        </div>
      }
    >
      <div className="space-y-5 px-6 py-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-xl font-bold">{hasPlan ? planName : "No active plan"}</span>
          {status.kind === "trial" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/12 px-2.5 py-0.5 text-sm font-medium text-warning">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-warning" />
              Free trial
            </span>
          )}
          {trial && <span className="text-muted-foreground">{trial}</span>}
        </div>

        {hasPlan && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <UsageTile label="Organizations" used={ownedCount} limit={plan ? planLimit(plan, "workspace_limit") : undefined} />
            <UsageTile
              label="Mailboxes"
              used={mailboxesUsed}
              limit={accountCapacity(mailboxLimit, ownedCount)}
              caption={typeof mailboxLimit === "number" ? `${mailboxLimit} per organization` : undefined}
            />
            <UsageTile
              label="Teams"
              used={teamsUsed}
              limit={accountCapacity(teamLimit, ownedCount)}
              caption={typeof teamLimit === "number" ? `${teamLimit} per organization` : undefined}
            />
            <div className="rounded-lg border bg-surface-nested p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">History</p>
              <p className="mt-2 font-mono text-2xl font-bold">
                {historyDays === null ? "Unlimited" : historyDays === undefined ? "—" : <>{historyDays} <span className="text-base font-normal text-muted-foreground">days</span></>}
              </p>
            </div>
          </div>
        )}

        <p className="text-sm text-muted-foreground">
          {planFooter(status)}{" "}
          <Link href="/pricing" className="font-medium text-primary hover:underline">Compare plans</Link>
        </p>
      </div>
    </Section>
  );
}

function UsageTile({ label, used, limit, caption }: { label: string; used: number; limit: number | null | undefined; caption?: string }) {
  const percent = typeof limit === "number" && limit > 0 ? Math.min(100, (used / limit) * 100) : null;
  return (
    <div className="rounded-lg border bg-surface-nested p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
        {used}
        <span className="text-base font-normal text-muted-foreground">
          {limit === null ? " / Unlimited" : typeof limit === "number" ? ` / ${limit}` : ""}
        </span>
      </p>
      {percent !== null && (
        <div className="mt-3 h-1 rounded-full bg-muted" aria-hidden="true">
          <div className={cn("h-full rounded-full", percent >= 100 ? "bg-destructive" : "bg-primary")} style={{ width: `${percent}%` }} />
        </div>
      )}
      {caption && <p className="mt-2 text-xs text-muted-foreground">{caption}</p>}
    </div>
  );
}

const ROLE_LABEL: Record<WorkspaceRole, string> = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member" };

function OrganizationsSection({ overviews }: { overviews: WorkspaceOverview[] }) {
  const router = useRouter();
  const { workspaces, activeWorkspace, selectWorkspace, refetch } = useWorkspace();
  const allowance = useWorkspaceAllowance(workspaces);
  const [createOpen, setCreateOpen] = useState(false);

  function view(overview: WorkspaceOverview) {
    if (activeWorkspace?.id !== overview.workspace.id) selectWorkspace(overview.workspace.id);
    router.push(workspaceViewPath(overview));
  }

  const action = allowance.canCreate ? (
    <Button variant="outline" onClick={() => setCreateOpen(true)}>
      <Plus className="h-4 w-4" aria-hidden="true" />New organization
    </Button>
  ) : allowance.limit !== undefined ? (
    <Button asChild variant="outline">
      <Link href="/pricing"><Lock className="h-4 w-4" aria-hidden="true" />New organization</Link>
    </Button>
  ) : undefined;

  return (
    <Section title="Organizations" description="Mailboxes and members are managed inside each organization." action={action}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-surface-nested text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr className="border-b">
              <th className="px-6 py-3 font-medium">Organization</th>
              <th className="px-4 py-3 font-medium">Your role</th>
              <th className="px-4 py-3 font-medium">Mailboxes</th>
              <th className="px-4 py-3 font-medium">Members</th>
              <th className="px-6 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {overviews.map((overview) => (
              <tr key={overview.workspace.id}>
                <td className="px-6 py-4">
                  <span className="flex items-center gap-3">
                    <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/12 text-xs font-semibold text-primary">
                      {overview.workspace.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="font-medium">{overview.workspace.name}</span>
                  </span>
                </td>
                <td className="px-4 py-4">
                  <span className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-medium",
                    overview.workspace.role === "OWNER" ? "bg-primary/12 text-primary" : "border text-muted-foreground",
                  )}>
                    {ROLE_LABEL[overview.workspace.role] ?? overview.workspace.role}
                  </span>
                </td>
                <td className="px-4 py-4 tabular-nums">{overview.mailboxes ?? "—"}</td>
                <td className="px-4 py-4 tabular-nums">{overview.memberCount ?? "—"}</td>
                <td className="px-6 py-4 text-right">
                  <button type="button" onClick={() => view(overview)} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
                    View <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CreateWorkspaceDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={async (newWorkspaceId) => {
          await refetch();
          selectWorkspace(newWorkspaceId);
        }}
      />
    </Section>
  );
}

function FeaturesSection({ plan }: { plan: Plan | undefined }) {
  return (
    <Section title="Features" description="Capabilities enabled on your plan.">
      <div className="flex flex-wrap gap-2 px-6 py-5">
        {BOOLEAN_FEATURE_ORDER.map((key) => {
          const enabled = plan ? planHasFeature(plan, key) : false;
          return (
            <span
              key={key}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm",
                enabled ? "bg-muted font-medium" : "text-muted-foreground",
              )}
            >
              {!enabled && <Lock className="h-3 w-3" aria-label="Not on your plan" />}
              {humanizeFeatureKey(key)}
            </span>
          );
        })}
      </div>
    </Section>
  );
}

/** No self-serve delete endpoint yet, so this requests deletion from the Watchlane team. */
function DangerZone() {
  const href = CONTACT_EMAIL ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Delete my Watchlane account")}` : null;
  return (
    <Section title="Danger zone" description="Irreversible actions for your account.">
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
        <div>
          <p className="font-medium">Delete account</p>
          <p className="text-sm text-muted-foreground">
            Permanently deletes your account and every organization you own, with all mailboxes and data. Cannot be undone.
          </p>
        </div>
        {href ? (
          <Button asChild variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/8 hover:text-destructive">
            <a href={href}><Trash2 className="h-4 w-4" aria-hidden="true" />Request deletion</a>
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">Contact the Watchlane team to delete your account.</p>
        )}
      </div>
    </Section>
  );
}
