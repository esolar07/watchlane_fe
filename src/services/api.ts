import {
  Team,
  TeamDetail,
  CreateTeamPayload,
  UpdateTeamPayload,
} from "@/types/team";
import {
  CoverageMetrics,
  DashboardSummary,
  AggregateDashboard,
  OperationalDashboard,
  TeamDashboard,
  PerformanceDashboard,
} from "@/types/dashboard";
import { MeResponse } from "@/types/auth";
import { EmailAccount, EmailFolder } from "@/types/email-account";
import { Plan } from "@/types/plan";
import { Rule, CreateRulePayload } from "@/types/rule";
import {
  WorkspaceSummary,
  WorkspaceDetail,
  WorkspaceMember,
  WorkspaceMemberRow,
  AssignableWorkspaceRole,
} from "@/types/workspace";
import { Entitlements } from "@/types/entitlements";
import type { BillingSubscription } from "@/types/billing";
import {
  MailboxInvite,
  MailboxInviteRecord,
  CreateMailboxInviteResult,
} from "@/types/mailbox-invite";
import {
  WORKSPACE_HEADER_NAME,
  TEAM_HEADER_NAME,
  getActiveWorkspaceId,
} from "@/lib/workspace/constants";
import { parseHttpError } from "@/lib/errors";
import type {
  MailboxReportDetail,
  MailboxReportList,
  MailboxType,
  ReportSettings,
  ReportSettingsUpdate,
  ReportWindowQuery,
  WeeklyReport,
  WeeklyReportFilters,
  WeeklyReportSummary,
} from "@/types/reporting";

const BASE_URL = process.env.NEXT_PUBLIC_WATCHLANE_BASE_API;

function unwrapList<T>(body: unknown, ...keys: string[]): T[] {
  if (Array.isArray(body)) return body as T[];
  if (body && typeof body === "object") {
    const bag = body as Record<string, unknown>;
    for (const key of keys) {
      const candidate = bag[key];
      if (Array.isArray(candidate)) return candidate as T[];
    }
  }
  return [];
}

type Scope = "workspace" | "team" | "none";

interface RequestOptions {
  method?: string;
  body?: unknown;
  scope?: Scope;
  teamId?: string;
  extraHeaders?: Record<string, string>;
}

function buildScopedHeaders(scope: Scope, teamId?: string): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const workspaceId = getActiveWorkspaceId();
  if (scope !== "none" && workspaceId) headers[WORKSPACE_HEADER_NAME] = workspaceId;
  if (scope === "team" && teamId) headers[TEAM_HEADER_NAME] = teamId;
  return headers;
}

async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const scope = options.scope ?? "none";
  const headers = { ...buildScopedHeaders(scope, options.teamId), ...options.extraHeaders };
  const response = await fetch(`${BASE_URL}${path}`, {
    method: options.method ?? "GET",
    credentials: "include",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  if (!response.ok) throw await parseHttpError(response, `Request failed: ${path}`);
  if (response.status === 204) return undefined as T;
  return response.json();
}

export function getMe(): Promise<MeResponse> {
  return apiRequest<MeResponse>("/api/me");
}

export function updateMe(payload: { name: string }): Promise<MeResponse> {
  return apiRequest<MeResponse>("/api/me", { method: "PATCH", body: payload });
}

export function getDashboardSummary(): Promise<DashboardSummary> {
  return apiRequest<DashboardSummary>("/api/dashboard/summary");
}

export function getTeams(): Promise<TeamDetail[]> {
  return apiRequest<TeamDetail[]>("/api/teams");
}

export function getTeam(teamId: string): Promise<TeamDetail> {
  return apiRequest<TeamDetail>(`/api/teams/${teamId}`, { scope: "team", teamId });
}

export function updateTeam(teamId: string, payload: UpdateTeamPayload): Promise<TeamDetail> {
  return apiRequest<TeamDetail>(`/api/teams/${teamId}`, {
    method: "PUT",
    scope: "team",
    teamId,
    body: payload,
  });
}

/** POST /api/teams reads the settings as top-level fields (unlike PUT, which takes `settings`). */
export function createTeam(payload: CreateTeamPayload): Promise<Team> {
  const body = { name: payload.name, ...payload.settings };
  return apiRequest<Team>("/api/teams", { method: "POST", scope: "workspace", body });
}

/** Targets a specific workspace instead of the active one. */
function workspaceHeader(workspaceId: string | undefined): Record<string, string> | undefined {
  return workspaceId ? { [WORKSPACE_HEADER_NAME]: workspaceId } : undefined;
}

export function regenerateInviteCode(teamId: string): Promise<TeamDetail> {
  return apiRequest<TeamDetail>(`/api/teams/${teamId}/regenerate-invite`, {
    method: "POST",
    scope: "team",
    teamId,
  });
}

export async function getAuthMailboxUrl(mailbox: string, teamId: string): Promise<{ url: string }> {
  const url = new URL(`${BASE_URL}/api/auth/${mailbox}/connect-url`);
  url.searchParams.set("teamId", teamId);
  const response = await fetch(url.toString(), { credentials: "include" });
  if (!response.ok) throw await parseHttpError(response, "Failed to get mailbox connection URL");
  return response.json();
}

export async function getInviteUrl(inviteCode: string): Promise<{ url: string; teamName: string }> {
  const response = await fetch(
    `${BASE_URL}/api/auth/microsoft/invite-url?inviteCode=${encodeURIComponent(inviteCode)}`,
    { credentials: "include" },
  );
  if (response.status === 404) throw new Error("Invalid or expired invite link");
  if (!response.ok) throw await parseHttpError(response, "Failed to get invite URL");
  return response.json();
}

export async function getAuthUrls(): Promise<{ microsoft: string; google: string }> {
  const response = await fetch(`${BASE_URL}/api/auth/urls`, { credentials: "include" });
  if (!response.ok) throw await parseHttpError(response, "Failed to fetch auth URLs");
  return response.json();
}

/**
 * KPIs for the active workspace (sent as X-Workspace-Id). The backend answers 403 for a
 * workspace where the user has no team, and covers every workspace when no header is sent.
 */
export function getAggregateDashboard(
  params: { startDate: string; endDate: string },
  { allWorkspaces = false }: { allWorkspaces?: boolean } = {},
): Promise<AggregateDashboard> {
  const query = new URLSearchParams(params).toString();
  return apiRequest<AggregateDashboard>(`/api/dashboard/aggregate?${query}`, { scope: allWorkspaces ? "none" : "workspace" });
}

/** Per-team compliance and thread counts for a period. Covers every team the user belongs to. */
export async function getCoverageMetrics(params: { startDate: string; endDate: string }): Promise<CoverageMetrics[]> {
  const query = new URLSearchParams(params).toString();
  const body = await apiRequest<CoverageMetrics[] | CoverageMetrics>(`/api/dashboard/coverage?${query}`);
  return Array.isArray(body) ? body : [body];
}

export function getTeamDashboard(params: {
  teamId: string;
  startDate: string;
  endDate: string;
}): Promise<TeamDashboard> {
  const query = new URLSearchParams({ startDate: params.startDate, endDate: params.endDate }).toString();
  return apiRequest<TeamDashboard>(`/api/dashboard/team?${query}`, { scope: "team", teamId: params.teamId });
}

export function getOperationalDashboard(params: {
  teamId: string;
  repId?: string;
}): Promise<OperationalDashboard> {
  const query = new URLSearchParams(params.repId ? { repId: params.repId } : {}).toString();
  const suffix = query ? `?${query}` : "";
  return apiRequest<OperationalDashboard>(`/api/dashboard/operational${suffix}`, {
    scope: "team",
    teamId: params.teamId,
  });
}

export function getPerformanceDashboard(params: {
  teamId: string;
  startDate: string;
  endDate: string;
  repId?: string;
}): Promise<PerformanceDashboard> {
  const query = new URLSearchParams({
    startDate: params.startDate,
    endDate: params.endDate,
    ...(params.repId ? { repId: params.repId } : {}),
  }).toString();
  return apiRequest<PerformanceDashboard>(`/api/dashboard/performance?${query}`, {
    scope: "team",
    teamId: params.teamId,
  });
}

export function triggerSync(): Promise<{ message: string }> {
  return apiRequest<{ message: string }>("/api/dashboard/sync", { method: "POST" });
}

export async function getEmailAccounts(teamId: string): Promise<EmailAccount[]> {
  const body = await apiRequest<unknown>(`/api/email-accounts?teamId=${encodeURIComponent(teamId)}`, {
    scope: "team",
    teamId,
  });
  return unwrapList<EmailAccount>(body, "emailAccounts", "accounts");
}

export function getEmailAccount(accountId: string, teamId: string): Promise<EmailAccount> {
  return apiRequest<EmailAccount>(`/api/email-accounts/${accountId}`, { scope: "team", teamId });
}

export async function getEmailAccountFolders(
  accountId: string,
  teamId: string,
): Promise<{ folders: EmailFolder[] }> {
  const body = await apiRequest<unknown>(`/api/email-accounts/${accountId}/folders`, {
    scope: "team",
    teamId,
  });
  return { folders: unwrapList<EmailFolder>(body, "folders", "data") };
}

/** Disconnects a mailbox. Allowed for team owners/admins and the mailbox's own user. */
export function removeEmailAccount(accountId: string): Promise<void> {
  return apiRequest<void>(`/api/email-accounts/${accountId}`, { method: "DELETE" });
}

export function setFolderMonitored(
  folderId: string,
  monitored: boolean | null,
  teamId: string,
): Promise<{ folder: EmailFolder }> {
  return apiRequest<{ folder: EmailFolder }>(`/api/folders/${folderId}/monitored`, {
    method: "PATCH",
    scope: "team",
    teamId,
    body: { monitored },
  });
}

export async function getRules(teamId: string): Promise<Rule[]> {
  const body = await apiRequest<unknown>(`/api/rules?teamId=${encodeURIComponent(teamId)}`, {
    scope: "team",
    teamId,
  });
  return unwrapList<Rule>(body, "rules", "data");
}

export function createRule(payload: CreateRulePayload & { teamId: string }): Promise<{ rule: Rule }> {
  const { teamId, ...rest } = payload;
  return apiRequest<{ rule: Rule }>("/api/rules", {
    method: "POST",
    scope: "team",
    teamId,
    body: rest,
  });
}

export function listWorkspaces(): Promise<{ workspaces: WorkspaceSummary[] }> {
  return apiRequest<{ workspaces: WorkspaceSummary[] }>("/api/workspaces");
}

export function createWorkspace(name: string): Promise<WorkspaceSummary> {
  return apiRequest<WorkspaceSummary>("/api/workspaces", { method: "POST", body: { name } });
}

export function getCurrentWorkspace(): Promise<WorkspaceDetail> {
  return apiRequest<WorkspaceDetail>("/api/workspaces/current", { scope: "workspace" });
}

export function updateCurrentWorkspace(name: string): Promise<WorkspaceDetail> {
  return apiRequest<WorkspaceDetail>("/api/workspaces/current", {
    method: "PATCH",
    scope: "workspace",
    body: { name },
  });
}

/** Members of the active workspace, or of `workspaceId`. The owner is not included. */
function toWorkspaceMember(row: WorkspaceMemberRow): WorkspaceMember {
  return { id: row.id, userId: row.userId, role: row.role, name: row.user?.name ?? null, email: row.user?.email ?? "" };
}

export async function listWorkspaceMembers(workspaceId?: string): Promise<{ members: WorkspaceMember[] }> {
  const raw = await apiRequest<{ members: WorkspaceMemberRow[] }>("/api/workspaces/current/members", {
    scope: "workspace",
    extraHeaders: workspaceHeader(workspaceId),
  });
  return { members: (raw.members ?? []).map(toWorkspaceMember) };
}

/** Adds someone by email (the backend creates a placeholder user if they haven't signed up). */
export function addWorkspaceMember(email: string, role?: AssignableWorkspaceRole): Promise<unknown> {
  return apiRequest<unknown>("/api/workspaces/current/members", {
    method: "POST",
    scope: "workspace",
    body: { email, role },
  });
}

/** memberId is the membership row id (WorkspaceMember.id). */
export function updateWorkspaceMemberRole(memberId: string, role: AssignableWorkspaceRole): Promise<unknown> {
  return apiRequest<unknown>(`/api/workspaces/current/members/${memberId}`, {
    method: "PATCH",
    scope: "workspace",
    body: { role },
  });
}

/** memberId is the membership row id (WorkspaceMember.id). */
export function removeWorkspaceMember(memberId: string): Promise<void> {
  return apiRequest<void>(`/api/workspaces/current/members/${memberId}`, {
    method: "DELETE",
    scope: "workspace",
  });
}

interface CreateMailboxInviteRaw {
  invite: MailboxInviteRecord;
  url: string;
  emailed: boolean;
}

export async function createMailboxInvite(
  teamId: string,
  sendToEmail?: string,
): Promise<CreateMailboxInviteResult> {
  const path = `/api/teams/${teamId}/mailbox-invites`;
  const body = sendToEmail ? { sendToEmail } : {};
  const raw = await apiRequest<CreateMailboxInviteRaw>(path, {
    method: "POST", scope: "team", teamId, body,
  });
  return { invite: { ...raw.invite, url: raw.url }, emailed: raw.emailed };
}

export async function listMailboxInvites(teamId: string): Promise<MailboxInvite[]> {
  const path = `/api/teams/${teamId}/mailbox-invites`;
  const raw = await apiRequest<{ invites: MailboxInvite[] }>(path, {
    scope: "team", teamId,
  });
  return raw.invites ?? [];
}

export function revokeMailboxInvite(teamId: string, inviteId: string): Promise<void> {
  const path = `/api/teams/${teamId}/mailbox-invites/${inviteId}`;
  return apiRequest<void>(path, { method: "DELETE", scope: "team", teamId });
}

export async function getPlans(): Promise<Plan[]> {
  const raw = await apiRequest<{ plans: Plan[] }>("/api/plans");
  return raw.plans ?? [];
}

/** Entitlements of the active workspace, or of `workspaceId`. */
export async function getEntitlements(workspaceId?: string): Promise<Entitlements> {
  const raw = await apiRequest<Entitlements & { usage?: Partial<Entitlements["usage"]> & { orgs_used?: number } }>(
    "/api/entitlements",
    { scope: "workspace", extraHeaders: workspaceHeader(workspaceId) },
  );
  return {
    ...raw,
    trialEndsAt: raw.trialEndsAt ?? null,
    gracePeriodEndsAt: raw.gracePeriodEndsAt ?? null,
    usage: {
      workspaces_used: raw.usage?.workspaces_used ?? 0,
      teams_used: raw.usage?.teams_used ?? raw.usage?.orgs_used ?? 0,
      mailboxes_used: raw.usage?.mailboxes_used ?? 0,
    },
  };
}

// ── Billing ──────────────────────────────────────────────────────────────────

/** Starts Stripe Checkout for a plan; the backend picks the price. Returns the hosted Checkout URL. */
export function startCheckout(planSlug: string): Promise<{ url: string }> {
  return apiRequest<{ url: string }>("/api/billing/checkout", { method: "POST", body: { planSlug } });
}

/** Returns a Stripe Customer Portal URL (payment method, invoices, plan changes, cancellation). */
export function openBillingPortal(): Promise<{ url: string }> {
  return apiRequest<{ url: string }>("/api/billing/portal", { method: "POST" });
}

export function getBillingSubscription(): Promise<BillingSubscription> {
  return apiRequest<BillingSubscription>("/api/billing/subscription");
}

// ── Reporting ────────────────────────────────────────────────────────────────

function toQueryString(params: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : "";
}

export function getMailboxReports(window: ReportWindowQuery, mailboxType?: MailboxType): Promise<MailboxReportList> {
  return apiRequest<MailboxReportList>(`/api/reports/mailboxes${toQueryString({ ...window, mailboxType })}`, { scope: "workspace" });
}

/** folderId needs the folder_monitoring feature (403 without it). */
export function getMailboxReport(mailboxId: string, window: ReportWindowQuery, folderId?: string): Promise<MailboxReportDetail> {
  const path = `/api/reports/mailboxes/${encodeURIComponent(mailboxId)}${toQueryString({ ...window, folderId })}`;
  return apiRequest<MailboxReportDetail>(path, { scope: "workspace" });
}

/** OWNER/ADMIN. Generated workspace reports, newest first. */
export async function listWeeklyReports(filters: WeeklyReportFilters = {}): Promise<WeeklyReportSummary[]> {
  const raw = await apiRequest<{ reports: WeeklyReportSummary[] }>(`/api/reports/weekly/snapshots${toQueryString({ ...filters })}`, { scope: "workspace" });
  return raw.reports ?? [];
}

/** OWNER/ADMIN. A stored snapshot with its delivery summary. */
export async function getWeeklyReport(reportId: string): Promise<WeeklyReport> {
  const raw = await apiRequest<{ report: WeeklyReport }>(`/api/reports/weekly/${encodeURIComponent(reportId)}`, { scope: "workspace" });
  return raw.report;
}

/** OWNER/ADMIN. Requeues failed deliveries; emails go out within about 10 minutes. */
export function retryWeeklyReportDeliveries(reportId: string): Promise<{ requeued: number; report: WeeklyReport }> {
  return apiRequest<{ requeued: number; report: WeeklyReport }>(
    `/api/reports/weekly/${encodeURIComponent(reportId)}/deliveries/retry`,
    { method: "POST", scope: "workspace" },
  );
}

/** OWNER/ADMIN (403 for members). */
export function getReportSettings(): Promise<ReportSettings> {
  return apiRequest<ReportSettings>("/api/reports/settings", { scope: "workspace" });
}

export function updateReportSettings(update: ReportSettingsUpdate): Promise<ReportSettings> {
  return apiRequest<ReportSettings>("/api/reports/settings", { method: "PUT", scope: "workspace", body: update });
}
