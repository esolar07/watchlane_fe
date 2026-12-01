"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertOctagon, Building2, Lock, Mail, Plus, RefreshCw, Users } from "lucide-react";
import { BillingErrorMessage } from "@/components/BillingNotice";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SnapshotBreakdown } from "@/components/snapshot-breakdown";
import { DateRangeMenu } from "@/components/dashboard/DateRangeMenu";
import { KpiCard, type KpiDelta } from "@/components/dashboard/KpiCard";
import { RecentActivityCard, type TeamActivity } from "@/components/dashboard/RecentActivityCard";
import { TeamCoverageCard } from "@/components/dashboard/TeamCoverageCard";
import { useConnectMailbox } from "@/hooks/useConnectMailbox";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useEntitlements } from "@/hooks/useEntitlements";
import { useAllOperationalDashboards } from "@/hooks/useAllOperationalDashboards";
import { useDashboardPeriod, type PeriodData } from "@/hooks/useDashboardPeriod";
import { useDashboardTrend, type DashboardTrend } from "@/hooks/useDashboardTrend";
import { useWorkspaceMailboxes, workspaceHasNoMailboxes } from "@/hooks/useWorkspaceMailboxes";
import { canComparePrevious, presetRangeLabel, previousPeriodLabel, type DatePreset } from "@/lib/date-presets";
import { cn, formatMinutes } from "@/lib/utils";
import { createFirstTeam } from "@/lib/workspace/create";

export default function DashboardPage() {
  const { viewingAllWorkspaces, workspaces, activeWorkspace } = useWorkspace();
  // Owners/admins of a workspace with no team can still start connecting (the team is created on click).
  const canCreateFirstTeam = !viewingAllWorkspaces && (activeWorkspace?.role === "OWNER" || activeWorkspace?.role === "ADMIN");
  const { teams, mailboxCounts, isLoading: teamsLoading } = useWorkspaceMailboxes({ allWorkspaces: viewingAllWorkspaces });
  const { entitlements } = useEntitlements();
  const [datePreset, setDatePreset] = useState<DatePreset>("7d");
  const teamIds = useMemo(() => teams.map((team) => team.id), [teams]);
  const comparePrevious = canComparePrevious(datePreset, entitlements?.features.history_days ?? null);
  const period = useDashboardPeriod(datePreset, teamIds, comparePrevious, viewingAllWorkspaces);
  const trend = useDashboardTrend(datePreset, teamIds, viewingAllWorkspaces);
  // In "All workspaces", each team row says which workspace it belongs to.
  const workspaceNames = viewingAllWorkspaces
    ? Object.fromEntries(workspaces.map((workspace) => [workspace.id, workspace.name]))
    : undefined;
  const perTeam = useAllOperationalDashboards(teams);
  const hasMailboxes = !teamsLoading && teams.length > 0 && !workspaceHasNoMailboxes(mailboxCounts);

  function refetchAll() {
    period.refetch();
    perTeam.refetch();
  }

  return (
    <div className="space-y-6">
      <DashboardHeader
        datePreset={datePreset}
        onDatePresetChange={setDatePreset}
        onRefresh={refetchAll}
        isRefreshing={period.isLoading || perTeam.isLoading}
        teams={teams}
        showControls={hasMailboxes}
      />
      {teamsLoading || (period.isLoading && !period.current) ? (
        <LoadingState />
      ) : teams.length === 0 && !canCreateFirstTeam ? (
        <EmptyOrgsState />
      ) : !hasMailboxes ? (
        <NoMailboxState teams={teams} workspaceName={activeWorkspace?.name ?? "My team"} />
      ) : period.error ? (
        <ErrorBanner message={period.error} />
      ) : period.current ? (
        <>
          <KpiRow current={period.current} previous={period.previous} datePreset={datePreset} trend={trend} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="min-w-0 space-y-6 lg:col-span-2">
              <TeamCoverageCard
                teams={teams}
                coverage={period.current.coverage}
                mailboxCounts={mailboxCounts}
                workspaceNames={workspaceNames}
                periodLabel={presetRangeLabel(datePreset)}
                trends={trend.teamCompliance}
              />
              <SnapshotBreakdown
                openCount={period.current.aggregate.totalOpenThreads}
                overdueCount={period.current.aggregate.totalOverdue}
                atRiskCount={period.current.aggregate.totalAtRisk}
              />
            </div>
            <RecentActivityCard
              activity={perTeam.entries.flatMap((entry): TeamActivity[] =>
                (entry.data?.recentActivity ?? []).map((item) => ({ teamName: entry.teamName, item })))}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}

interface DashboardHeaderProps {
  datePreset: DatePreset;
  onDatePresetChange: (next: DatePreset) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  teams: { id: string }[];
  /** Range / refresh / connect only make sense once mailboxes exist. */
  showControls: boolean;
}

function DashboardHeader({ datePreset, onDatePresetChange, onRefresh, isRefreshing, teams, showControls }: DashboardHeaderProps) {
  const { activeWorkspace, viewingAllWorkspaces } = useWorkspace();
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[21px] font-semibold tracking-[-0.02em]">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            SLA performance across{" "}
            <span className="font-medium text-foreground">
              {viewingAllWorkspaces ? "all workspaces" : activeWorkspace?.name ?? "all teams"}
            </span>
            {showControls && <> · {presetRangeLabel(datePreset).toLowerCase()}</>}
          </p>
        </div>
        {showControls && (
          <div className="flex flex-wrap items-center gap-2">
            <DateRangeMenu value={datePreset} onChange={onDatePresetChange} />
            <Button variant="outline" size="sm" onClick={onRefresh} disabled={isRefreshing}>
              <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} aria-hidden="true" />
              Refresh
            </Button>
            <ConnectMailboxButton teams={teams} />
          </div>
        )}
      </div>
    </div>
  );
}

/** One team: connects straight into it. Several: picks the team on /teams. At the plan limit: links to plans. */
function ConnectMailboxButton({ teams }: { teams: { id: string }[] }) {
  const { isAtLimit } = useEntitlements();
  const { connectingTeamId, connectError, connectMailbox } = useConnectMailbox();
  const onlyTeamId = teams.length === 1 ? teams[0].id : null;
  if (isAtLimit("mailbox_limit")) {
    return (
      <Button asChild size="sm" variant="outline">
        <Link href="/pricing"><Lock className="h-4 w-4" aria-hidden="true" />Add more mailboxes</Link>
      </Button>
    );
  }
  return (
    <div className="flex flex-col items-end gap-2">
      {onlyTeamId ? (
        <Button size="sm" onClick={() => connectMailbox(onlyTeamId)} disabled={connectingTeamId !== null}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          {connectingTeamId ? "Redirecting…" : "Connect mailbox"}
        </Button>
      ) : (
        <Button asChild size="sm">
          <Link href="/teams"><Plus className="h-4 w-4" aria-hidden="true" />Connect mailbox</Link>
        </Button>
      )}
      <BillingErrorMessage error={connectError} />
    </div>
  );
}

function sumThreads(data: PeriodData): number {
  return data.coverage.reduce((total, row) => total + row.totalInbound, 0);
}

function responseDelta(current: number, previous: number | undefined): KpiDelta | null {
  if (previous === undefined || current <= 0 || previous <= 0) return null;
  const diff = previous - current;
  if (Math.abs(diff) < 1) return { text: "No change", direction: "flat", tone: "neutral" };
  return diff > 0
    ? { text: `${formatMinutes(diff)} faster`, direction: "up", tone: "good" }
    : { text: `${formatMinutes(-diff)} slower`, direction: "down", tone: "bad" };
}

function complianceDelta(current: number, previous: number | undefined): KpiDelta | null {
  if (previous === undefined) return null;
  const diff = current - previous;
  if (Math.abs(diff) < 0.05) return { text: "No change", direction: "flat", tone: "neutral" };
  return { text: `${Math.abs(diff).toFixed(1)} pts`, direction: diff > 0 ? "up" : "down", tone: diff > 0 ? "good" : "bad" };
}

/** "42" + "m" under an hour; "2h 14m" with no unit above. */
function splitDuration(minutes: number): { value: string; unit?: string } {
  if (minutes <= 0) return { value: "—" };
  if (minutes < 60) return { value: String(Math.round(minutes)), unit: "m" };
  return { value: formatMinutes(minutes) };
}

function impactedTeamsLine(impacted: number, total: number): string {
  return `Live · ${impacted} of ${total} ${total === 1 ? "team" : "teams"} impacted`;
}

/** Response time and compliance follow the date range; overdue and oldest gap are live, right now. */
function KpiRow({ current, previous, datePreset, trend }: {
  current: PeriodData;
  previous: PeriodData | null;
  datePreset: DatePreset;
  trend: DashboardTrend;
}) {
  const comparison = previousPeriodLabel(datePreset);
  const { aggregate } = current;
  const hasThreads = sumThreads(current) > 0;
  const previousHasThreads = previous ? sumThreads(previous) > 0 : false;
  const compliance = aggregate.slaCompliancePercent;
  const previousCompliance = previous && previousHasThreads ? previous.aggregate.slaCompliancePercent : undefined;
  const response = splitDuration(aggregate.avgResponseMinutes);
  const oldestGap = splitDuration(aggregate.oldestGapMinutes);
  const noComparison = previous ? undefined : "No comparison for this range";

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        label="Avg response time"
        help="Average time to send the first reply, across replied threads in the selected period."
        helpLink="/help#response-time"
        value={response.value}
        unit={response.unit}
        delta={responseDelta(current.aggregate.avgResponseMinutes, previous?.aggregate.avgResponseMinutes)}
        comparisonLabel={comparison}
        footer={noComparison}
        trend={trend.responseMinutes}
        trendTone="success"
      />
      <KpiCard
        label="SLA compliance"
        help="Replies within SLA divided by replies in the selected period."
        helpLink="/help#sla-compliance"
        value={hasThreads ? compliance.toFixed(1) : "—"}
        unit={hasThreads ? "%" : undefined}
        delta={hasThreads ? complianceDelta(compliance, previousCompliance) : null}
        comparisonLabel={comparison}
        footer={noComparison}
        trend={trend.compliance}
        trendTone="primary"
      />
      <KpiCard
        label="Overdue"
        help="Threads currently past SLA awaiting a reply, across all teams."
        helpLink="/help#breach"
        value={aggregate.totalOverdue.toLocaleString()}
        valueClassName={aggregate.totalOverdue > 0 ? "text-destructive" : undefined}
        footer={impactedTeamsLine(aggregate.impactedTeams?.length ?? 0, aggregate.totalTeams ?? 0)}
      />
      <KpiCard
        label="Oldest gap"
        help="Longest-waiting open thread across all teams."
        helpLink="/help#oldest-gap"
        value={oldestGap.value}
        unit={oldestGap.unit}
        footer="Live · longest-waiting open thread"
      />
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center py-24">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

function EmptyOrgsState() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Building2 className="h-6 w-6 text-muted-foreground" />
        </div>
        <h3 className="text-sm font-medium">No teams</h3>
        <p className="text-sm text-muted-foreground">
          Create or join an team to see live activity here.
        </p>
      </CardContent>
    </Card>
  );
}

/** Static stand-ins for the KPI row, so a new workspace can see where its numbers will appear. */
function PlaceholderKpis() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="space-y-4 rounded-xl border bg-card/40 p-6">
          <div className="h-2.5 w-1/2 rounded-full bg-muted" />
          <div className="h-8 w-1/3 rounded-md bg-muted" />
          <div className="h-2 w-2/3 rounded-full bg-muted/70" />
        </div>
      ))}
    </div>
  );
}

function MicrosoftLogo() {
  return (
    <svg width="16" height="16" viewBox="0 0 23 23" aria-hidden="true">
      <path d="M1 1h10v10H1z" fill="#F25022" />
      <path d="M12 1h10v10H12z" fill="#7FBA00" />
      <path d="M1 12h10v10H1z" fill="#00A4EF" />
      <path d="M12 12h10v10H12z" fill="#FFB900" />
    </svg>
  );
}

/**
 * First-run state. With one team, "Continue with Microsoft" connects straight into it and
 * "Invite team" opens that team's mailbox invites; with several, both go to the teams list.
 * A workspace with no team yet (e.g. created before workspaces came with one) gets its first
 * team created on click, since mailboxes connect into a team.
 */
function NoMailboxState({ teams, workspaceName }: { teams: { id: string }[]; workspaceName: string }) {
  const router = useRouter();
  const { connectingTeamId, connectError, connectMailbox } = useConnectMailbox();
  const [preparing, setPreparing] = useState(false);
  const [prepareError, setPrepareError] = useState<unknown>(null);
  const onlyTeamId = teams.length === 1 ? teams[0].id : null;

  /** The team to act on: the only team, a newly created first team, or null (several teams). */
  async function resolveTeamId(): Promise<string | null> {
    if (onlyTeamId) return onlyTeamId;
    if (teams.length > 1) return null;
    setPreparing(true);
    setPrepareError(null);
    try {
      return (await createFirstTeam(workspaceName)).id;
    } catch (caught) {
      setPrepareError(caught);
      throw caught;
    } finally {
      setPreparing(false);
    }
  }

  async function handleConnect() {
    const teamId = await resolveTeamId().catch(() => undefined);
    if (teamId) connectMailbox(teamId);
    else if (teamId === null) router.push("/teams");
  }

  async function handleInvite() {
    const teamId = await resolveTeamId().catch(() => undefined);
    if (teamId) router.push(`/teams/${teamId}/email-accounts`);
    else if (teamId === null) router.push("/teams");
  }

  const busy = preparing || connectingTeamId !== null;
  return (
    <div className="space-y-6">
      <PlaceholderKpis />
      <Card className="rounded-xl">
        <CardContent className="flex flex-col items-center gap-5 px-6 py-20 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
            <Mail className="h-6 w-6 text-primary" aria-hidden="true" />
          </div>
          <div className="max-w-md space-y-2">
            <h2 className="text-lg font-semibold">Connect a mailbox to start tracking</h2>
            <p className="text-muted-foreground">
              Watchlane reads your team&apos;s Outlook inboxes to measure response times and surface SLA
              breaches. Connect your own mailbox, or invite teammates to connect theirs.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button onClick={handleConnect} disabled={busy}>
              <MicrosoftLogo />
              {connectingTeamId ? "Redirecting…" : "Continue with Microsoft"}
            </Button>
            <Button variant="outline" onClick={handleInvite} disabled={busy}>
              <Users className="h-4 w-4" aria-hidden="true" />
              Invite team
            </Button>
          </div>
          <BillingErrorMessage error={connectError ?? prepareError} />
          <p className="text-xs text-muted-foreground">Read-only access · Watchlane never sends or changes email</p>
        </CardContent>
      </Card>
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <Card className="border-destructive/30 bg-destructive/5">
      <CardContent className="flex items-center gap-3 py-6">
        <AlertOctagon className="h-5 w-5 shrink-0 text-destructive" />
        <p className="text-sm text-destructive">{message}</p>
      </CardContent>
    </Card>
  );
}
