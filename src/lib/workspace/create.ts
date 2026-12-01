import { createTeam, createWorkspace } from "@/services/api";
import type { Team } from "@/types/team";

/** SLA for a workspace's first team; the same default as creating a team on the Teams page. */
const FIRST_TEAM_SLA_MINUTES = 120;

/**
 * Creates a team in the ACTIVE workspace. Every workspace needs one: mailboxes connect into a
 * team. Named after the workspace; it can be renamed later.
 */
export function createFirstTeam(name: string): Promise<Team> {
  return createTeam({
    name,
    role: "OWNER",
    settings: {
      slaMinutes: FIRST_TEAM_SLA_MINUTES,
      slaEnabled: true,
      weeklyReportEnabled: false,
      weeklyReportDay: null,
      notifyOnBreach: false,
    },
  });
}

/**
 * Creates a workspace, makes it active, and gives it its first team, so the dashboard can go
 * straight to "Connect a mailbox". Used by onboarding and every "New workspace" action.
 */
export async function createWorkspaceWithFirstTeam(
  name: string,
  makeActive: (workspaceId: string) => void,
): Promise<{ workspaceId: string; teamId: string }> {
  const workspace = await createWorkspace(name);
  makeActive(workspace.id); // team creation is scoped to the active workspace
  const team = await createFirstTeam(name);
  return { workspaceId: workspace.id, teamId: team.id };
}
