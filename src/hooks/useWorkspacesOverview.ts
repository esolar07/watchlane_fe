"use client";

import { useEffect, useState } from "react";
import { getEntitlements, listWorkspaceMembers } from "@/services/api";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useWorkspaceMailboxes } from "@/hooks/useWorkspaceMailboxes";
import { useAllOperationalDashboards } from "@/hooks/useAllOperationalDashboards";
import type { TeamDetail } from "@/types/team";
import type { WorkspaceSummary } from "@/types/workspace";

export interface WorkspaceOverview {
  workspace: WorkspaceSummary;
  teams: TeamDetail[];
  /** Team "View workspace" opens: the first with a mailbox connected, else the first team. */
  primaryTeamId: string | null;
  /** Includes the owner. null = couldn't load. */
  memberCount: number | null;
  /** Connected mailboxes across the workspace's teams. null = couldn't load. */
  mailboxes: number | null;
  /** The workspace plan's mailbox limit: null = unlimited, undefined = unknown. */
  mailboxLimit: number | null | undefined;
  /** Newest activity (reply, breach, sync, ...) across its teams; null = none yet. */
  lastActivityAt: string | null;
}

interface WorkspaceDetails {
  memberCount: number | null;
  mailboxLimit: number | null | undefined;
}

async function loadDetails(workspaceId: string): Promise<WorkspaceDetails> {
  const [members, entitlements] = await Promise.all([
    listWorkspaceMembers(workspaceId).catch(() => null),
    getEntitlements(workspaceId).catch(() => null),
  ]);
  return {
    memberCount: members ? members.members.length + 1 : null, // the owner isn't a member row
    mailboxLimit: entitlements ? entitlements.features.mailbox_limit : undefined,
  };
}

function newest(timestamps: string[]): string | null {
  return timestamps.reduce<string | null>((latest, value) => (!latest || value > latest ? value : latest), null);
}

/** Where "View" goes: the workspace's team operational page, or the dashboard if it has no team. */
export function workspaceViewPath(overview: WorkspaceOverview): string {
  return overview.primaryTeamId ? `/teams/${overview.primaryTeamId}/operational` : "/dashboard";
}

/** One summary per workspace for the Workspaces page. */
export function useWorkspacesOverview() {
  const { workspaces, isLoading: workspacesLoading } = useWorkspace();
  const { teams, mailboxCounts, isLoading: teamsLoading } = useWorkspaceMailboxes({ allWorkspaces: true });
  const operational = useAllOperationalDashboards(teams);
  const [details, setDetails] = useState<Record<string, WorkspaceDetails>>({});
  const workspaceKey = workspaces.map((workspace) => workspace.id).join("|");

  useEffect(() => {
    let cancelled = false;
    const ids = workspaceKey.split("|").filter(Boolean);
    Promise.all(ids.map(async (id) => [id, await loadDetails(id)] as const)).then((entries) => {
      if (!cancelled) setDetails(Object.fromEntries(entries));
    });
    return () => { cancelled = true; };
  }, [workspaceKey]);

  const overviews: WorkspaceOverview[] = workspaces.map((workspace) => {
    const workspaceTeams = teams.filter((team) => team.workspaceId === workspace.id);
    const counts = workspaceTeams.map((team) => mailboxCounts[team.id]);
    const activity = operational.entries
      .filter((entry) => workspaceTeams.some((team) => team.id === entry.teamId))
      .flatMap((entry) => entry.data?.recentActivity.map((item) => item.timestamp) ?? []);
    const primaryTeam = workspaceTeams.find((team) => (mailboxCounts[team.id] ?? 0) > 0) ?? workspaceTeams[0];
    return {
      workspace,
      teams: workspaceTeams,
      primaryTeamId: primaryTeam?.id ?? null,
      memberCount: details[workspace.id]?.memberCount ?? null,
      mailboxes: counts.length > 0 && counts.every((count) => count === null) ? null : counts.reduce<number>((sum, count) => sum + (count ?? 0), 0),
      mailboxLimit: details[workspace.id]?.mailboxLimit,
      lastActivityAt: newest(activity),
    };
  });

  return { overviews, isLoading: workspacesLoading || teamsLoading };
}
