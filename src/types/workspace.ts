export type WorkspaceRole = "OWNER" | "ADMIN" | "MEMBER";
export type AssignableWorkspaceRole = "ADMIN" | "MEMBER";

export interface WorkspaceSummary {
  id: string;
  name: string;
  ownerUserId: string;
  role: WorkspaceRole;
  createdAt: string;
  updatedAt: string;
}

/** A workspace member, flattened from the API's { id, userId, role, user: { email, name } } rows. */
export interface WorkspaceMember {
  /** The membership row id; role changes and removal use this, not userId. */
  id: string;
  userId: string;
  name: string | null;
  email: string;
  role: AssignableWorkspaceRole;
}

/** The workspace owner isn't a member row. */
export interface WorkspaceMemberRow {
  id: string;
  userId: string;
  role: AssignableWorkspaceRole;
  user: { id: string; email: string; name: string | null };
}

export interface WorkspaceDetail {
  id: string;
  name: string;
  ownerUserId: string;
  members: WorkspaceMember[];
}
