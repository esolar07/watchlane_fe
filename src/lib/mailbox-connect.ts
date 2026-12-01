// The Microsoft OAuth callback redirects to /settings/mailbox?connected=true without saying
// which team the mailbox joined, so we remember it before leaving for Microsoft.

const STORAGE_KEY = "watchlane:connectingTeamId";

export function rememberConnectingTeam(teamId: string): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, teamId);
  } catch {
    // Storage blocked: the landing page falls back to the Teams list.
  }
}

/** Returns and forgets the team a mailbox was being connected to. */
export function takeConnectingTeam(): string | null {
  try {
    const teamId = window.sessionStorage.getItem(STORAGE_KEY);
    window.sessionStorage.removeItem(STORAGE_KEY);
    return teamId;
  } catch {
    return null;
  }
}
