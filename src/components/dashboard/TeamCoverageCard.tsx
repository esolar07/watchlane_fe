"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { complianceColor } from "@/components/coverage-metrics";
import { useWorkspace } from "@/hooks/useWorkspace";
import { Sparkline, type SparklineTone } from "@/components/dashboard/Sparkline";
import type { TrendSeries } from "@/hooks/useDashboardTrend";
import type { MailboxCounts } from "@/hooks/useWorkspaceMailboxes";
import { cn } from "@/lib/utils";
import type { CoverageMetrics } from "@/types/dashboard";

function complianceBar(percent: number): string {
  if (percent >= 90) return "bg-success";
  if (percent >= 70) return "bg-warning";
  return "bg-destructive";
}

function complianceTone(percent: number): SparklineTone {
  if (percent >= 90) return "success";
  if (percent >= 70) return "warning";
  return "destructive";
}

function mailboxLine(count: number | null | undefined): string {
  if (count === null || count === undefined) return "Mailboxes unavailable";
  return `${count} ${count === 1 ? "mailbox" : "mailboxes"} connected`;
}

interface CoverageTeam {
  id: string;
  name: string;
  workspaceId?: string;
}

interface TeamCoverageCardProps {
  teams: CoverageTeam[];
  coverage: CoverageMetrics[];
  mailboxCounts: MailboxCounts;
  periodLabel: string;
  /** Set in "All workspaces": rows then show "Workspace · N mailboxes connected". */
  workspaceNames?: Record<string, string>;
  /** Compliance per slice of the range, per team id. */
  trends?: Record<string, TrendSeries>;
}

/** One row per team: connected mailboxes, compliance bar and % for the selected period. */
export function TeamCoverageCard({ teams, coverage, mailboxCounts, periodLabel, workspaceNames, trends }: TeamCoverageCardProps) {
  const coverageByTeam = new Map(coverage.map((row) => [row.teamId, row]));
  return (
    <section className="rounded-lg border bg-card text-card-foreground">
      <header className="flex items-start justify-between gap-4 border-b px-4 py-3.5">
        <div>
          <h2 className="text-[13px] font-semibold tracking-[-0.01em]">Coverage by team</h2>
          <p className="text-sm text-muted-foreground">SLA compliance and connected mailboxes · {periodLabel.toLowerCase()}</p>
        </div>
        <Link href="/teams" className="inline-flex shrink-0 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          View all <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </header>
      <ul className="divide-y">
        {teams.map((team) => (
          <TeamRow
            key={team.id}
            team={team}
            metrics={coverageByTeam.get(team.id)}
            mailboxCount={mailboxCounts[team.id]}
            workspaceName={team.workspaceId ? workspaceNames?.[team.workspaceId] : undefined}
            trend={trends?.[team.id]}
          />
        ))}
      </ul>
    </section>
  );
}

function TeamRow({ team, metrics, mailboxCount, workspaceName, trend }: {
  team: CoverageTeam;
  metrics: CoverageMetrics | undefined;
  mailboxCount: number | null | undefined;
  workspaceName?: string;
  trend?: TrendSeries;
}) {
  const { activeWorkspace, selectWorkspace } = useWorkspace();
  const hasThreads = Boolean(metrics && metrics.totalInbound > 0);
  const percent = metrics?.compliancePercent ?? 0;
  // Team pages are workspace-scoped: opening a team from another workspace makes that workspace active.
  function openTeam() {
    if (team.workspaceId && team.workspaceId !== activeWorkspace?.id) selectWorkspace(team.workspaceId, { keepAllWorkspaces: true });
  }
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-4 hover:bg-accent sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_4.5rem_auto] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_4.5rem_8rem_auto]">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-sm font-semibold text-primary" aria-hidden="true">
          {team.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate font-medium">{team.name}</p>
          <p className="truncate text-sm text-muted-foreground">
            {workspaceName ? `${workspaceName} · ${mailboxLine(mailboxCount)}` : mailboxLine(mailboxCount)}
          </p>
        </div>
      </div>
      <div className="col-span-2 row-start-2 space-y-1.5 sm:col-span-1 sm:row-start-auto">
        <p className="font-mono text-xs text-muted-foreground">
          {hasThreads ? `${metrics!.totalInbound} threads tracked` : "No threads yet"}
        </p>
        <div className="h-1 rounded-full bg-muted" aria-hidden="true">
          {hasThreads && <div className={cn("h-full rounded-full", complianceBar(percent))} style={{ width: `${Math.min(100, percent)}%` }} />}
        </div>
      </div>
      <p className={cn("text-right font-mono font-semibold tabular-nums", hasThreads ? complianceColor(percent) : "text-muted-foreground")}>
        {hasThreads ? `${percent.toFixed(1)}%` : "—"}
      </p>
      <div className="hidden lg:block">
        {trend && <Sparkline data={trend} tone={hasThreads ? complianceTone(percent) : "primary"} width={128} height={32} />}
      </div>
      <Link href={`/teams/${team.id}/operational`} onClick={openTeam} className="inline-flex items-center gap-1 justify-self-end text-sm text-muted-foreground hover:text-foreground" aria-label={`View ${team.name}`}>
        View <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </li>
  );
}
