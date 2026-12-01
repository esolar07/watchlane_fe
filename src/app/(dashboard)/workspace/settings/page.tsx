"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, MoreHorizontal, Settings, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BillingErrorMessage } from "@/components/BillingNotice";
import { MailboxInvitePanel } from "@/components/MailboxInvitePanel";
import { useMe } from "@/hooks/useMe";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useWorkspaceMailboxes } from "@/hooks/useWorkspaceMailboxes";
import {
  addWorkspaceMember,
  getEmailAccounts,
  listWorkspaceMembers,
  removeWorkspaceMember,
  updateCurrentWorkspace,
  updateWorkspaceMemberRole,
} from "@/services/api";
import { formatMinutes } from "@/lib/utils";
import type { EmailAccount } from "@/types/email-account";
import type { TeamDetail } from "@/types/team";
import type { AssignableWorkspaceRole, WorkspaceMember } from "@/types/workspace";
import { DangerZone, MailboxesSection, MemberRow, Pill, ROLE_LABEL, Section } from "@/components/settings/SettingsParts";

const ASSIGNABLE_ROLES: AssignableWorkspaceRole[] = ["ADMIN", "MEMBER"];

function formatCreated(iso: string | undefined): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

/** Mailboxes of every team in the active workspace. */
function useWorkspaceEmailAccounts(teams: TeamDetail[]) {
  const [accounts, setAccounts] = useState<EmailAccount[]>([]);
  const [reloadToken, setReloadToken] = useState(0);
  const teamKey = teams.map((team) => team.id).join("|");
  useEffect(() => {
    let cancelled = false;
    const ids = teamKey.split("|").filter(Boolean);
    Promise.all(ids.map((teamId) => getEmailAccounts(teamId).then((list) => list.map((account) => ({ ...account, teamId }))).catch(() => [])))
      .then((lists) => { if (!cancelled) setAccounts(lists.flat()); });
    return () => { cancelled = true; };
  }, [teamKey, reloadToken]);
  return { accounts, reload: () => setReloadToken((token) => token + 1) };
}

/** Settings for the active workspace: details, SLA, members, mailboxes, invite links. */
export default function WorkspaceSettingsPage() {
  const { user } = useMe();
  const { activeWorkspace, refetch: refetchWorkspaces } = useWorkspace();
  const { teams, isLoading: teamsLoading } = useWorkspaceMailboxes();
  const { accounts, reload: reloadAccounts } = useWorkspaceEmailAccounts(teams);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [renameOpen, setRenameOpen] = useState(false);

  const loadMembers = useCallback(async () => {
    const { members: list } = await listWorkspaceMembers().catch(() => ({ members: [] as WorkspaceMember[] }));
    setMembers(list);
  }, []);

  useEffect(() => {
    if (!activeWorkspace) return;
    let cancelled = false;
    listWorkspaceMembers()
      .then(({ members: list }) => { if (!cancelled) setMembers(list); })
      .catch(() => { if (!cancelled) setMembers([]); });
    return () => { cancelled = true; };
  }, [activeWorkspace]);

  if (!activeWorkspace || teamsLoading) {
    return (
      <div className="flex justify-center py-24">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const canManage = activeWorkspace.role === "OWNER" || activeWorkspace.role === "ADMIN";
  const primaryTeam = teams.find((team) => accounts.some((account) => account.teamId === team.id)) ?? teams[0];
  const memberCount = members.length + 1; // the owner isn't a member row

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/workspace" className="hover:text-foreground">Organizations</Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{activeWorkspace.name}</span>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-medium text-foreground">Settings</span>
      </nav>

      <header className="flex items-start gap-4">
        <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-lg font-semibold text-primary">
          {activeWorkspace.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[21px] font-semibold tracking-[-0.02em]">{activeWorkspace.name}</h1>
          {formatCreated(activeWorkspace.createdAt) && (
            <p className="text-muted-foreground">Created {formatCreated(activeWorkspace.createdAt)}</p>
          )}
        </div>
        {canManage && (
          <Button variant="outline" onClick={() => setRenameOpen(true)}>
            <Settings className="h-4 w-4" aria-hidden="true" />Edit
          </Button>
        )}
      </header>

      <WorkspaceTabs teamId={primaryTeam?.id} memberCount={memberCount} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Organization details" description="General information about this organization.">
          <dl className="space-y-4 px-5 py-5">
            <div>
              <dt className="text-sm text-muted-foreground">Name</dt>
              <dd className="mt-1 text-lg font-medium">{activeWorkspace.name}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Your role</dt>
              <dd className="mt-1">
                <Pill tone={activeWorkspace.role === "OWNER" ? "primary" : "muted"}>{ROLE_LABEL[activeWorkspace.role]}</Pill>
              </dd>
            </div>
          </dl>
        </Section>
        <SlaSection teams={teams} />
      </div>

      <MembersSection
        members={members}
        ownerIsMe={activeWorkspace.ownerUserId === user?.id}
        me={user ? { name: user.name, email: user.email } : null}
        accounts={accounts}
        canManage={canManage}
        onChanged={loadMembers}
      />

      <MailboxesSection accounts={accounts} teams={teams} canManage={canManage} myEmail={user?.email} onRemoved={reloadAccounts} />

      {canManage && primaryTeam && <MailboxInvitePanel teamId={primaryTeam.id} />}

      {activeWorkspace.role === "OWNER" && <DangerZone name={activeWorkspace.name} mailboxCount={accounts.length} />}

      <RenameDialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        currentName={activeWorkspace.name}
        onSaved={refetchWorkspaces}
      />
    </div>
  );
}

/** The org's main views live on its team pages; Settings is this page. */
function WorkspaceTabs({ teamId, memberCount }: { teamId: string | undefined; memberCount: number }) {
  const tabs = [
    { label: "Overview", href: teamId ? `/teams/${teamId}/operational` : "/dashboard" },
    { label: "Members", href: "#members", count: memberCount },
    { label: "Coverage", href: teamId ? `/teams/${teamId}/performance` : "/dashboard" },
    { label: "Email accounts", href: teamId ? `/teams/${teamId}/email-accounts` : "/teams" },
  ];
  return (
    <nav aria-label="Organization" className="flex gap-1 overflow-x-auto border-b">
      {tabs.map((tab) => (
        <Link key={tab.label} href={tab.href} className="shrink-0 border-b-2 border-transparent px-3 py-2.5 text-sm text-muted-foreground hover:text-foreground">
          {tab.label}
          {tab.count !== undefined && <span className="ml-1.5 text-xs">{tab.count}</span>}
        </Link>
      ))}
      <span aria-current="page" className="shrink-0 border-b-2 border-foreground px-3 py-2.5 text-sm font-medium">Settings</span>
    </nav>
  );
}

/** SLA settings live on each team; show each team's tracking and target. */
function SlaSection({ teams }: { teams: TeamDetail[] }) {
  return (
    <Section title="SLA settings" description="Configure service level agreement tracking.">
      {teams.length === 0 ? (
        <p className="px-5 py-5 text-sm text-muted-foreground">No teams yet.</p>
      ) : (
        <ul className="divide-y px-5">
          {teams.map((team) => {
            const enabled = team.settings?.slaEnabled ?? false;
            const minutes = team.settings?.slaMinutes;
            return (
              <li key={team.id} className="space-y-3 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{teams.length > 1 ? `${team.name} · SLA tracking` : "SLA tracking"}</p>
                    <p className="text-sm text-muted-foreground">Monitor response time against your SLA target.</p>
                  </div>
                  <Pill tone={enabled ? "success" : "muted"}>{enabled ? "Enabled" : "Off"}</Pill>
                </div>
                <div className="flex items-center justify-between gap-3 border-t pt-3 text-sm">
                  <span className="text-muted-foreground">Response target</span>
                  <span className="flex items-center gap-3">
                    <span className="font-mono">{typeof minutes === "number" ? formatMinutes(minutes) : "—"}</span>
                    <Link href={`/teams/${team.id}`} className="text-primary hover:underline">Change</Link>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

function MembersSection({ members, ownerIsMe, me, accounts, canManage, onChanged }: {
  members: WorkspaceMember[];
  ownerIsMe: boolean;
  me: { name: string | null; email: string } | null;
  accounts: EmailAccount[];
  canManage: boolean;
  onChanged: () => Promise<void>;
}) {
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<unknown>(null);
  // A member's own mailbox is a connected mailbox with their address.
  const connectedAddresses = useMemo(() => new Set(accounts.map((account) => account.emailAddress.toLowerCase())), [accounts]);
  const hasOwn = (email: string) => connectedAddresses.has(email.toLowerCase());

  async function run(action: () => Promise<unknown>) {
    setError(null);
    try {
      await action();
      await onChanged();
    } catch (caught) {
      setError(caught);
    }
  }

  return (
    <Section
      id="members"
      icon={Users}
      title="Team members"
      description="People who belong to this organization."
      action={canManage && !adding ? (
        <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
          <UserPlus className="h-4 w-4" aria-hidden="true" />Add member
        </Button>
      ) : undefined}
    >
      {adding && <AddMemberForm onCancel={() => setAdding(false)} onAdded={async () => { setAdding(false); await onChanged(); }} />}
      <ul className="divide-y">
        {ownerIsMe && me && <MemberRow name={me.name} email={me.email} role="OWNER" hasOwnMailbox={hasOwn(me.email)} />}
        {members.map((member) => (
          <MemberRow
            key={member.id}
            name={member.name}
            email={member.email}
            role={member.role}
            hasOwnMailbox={hasOwn(member.email)}
            actions={canManage ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Manage ${member.name || member.email}`}>
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {ASSIGNABLE_ROLES.filter((role) => role !== member.role).map((role) => (
                    <DropdownMenuItem key={role} onSelect={() => run(() => updateWorkspaceMemberRole(member.id, role))}>
                      Make {ROLE_LABEL[role].toLowerCase()}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuItem className="text-destructive" onSelect={() => run(() => removeWorkspaceMember(member.id))}>
                    Remove from organization
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : undefined}
          />
        ))}
      </ul>
      {!ownerIsMe && members.length === 0 && <p className="px-5 py-4 text-sm text-muted-foreground">No members yet.</p>}
      {Boolean(error) && <div className="px-5 pb-4"><BillingErrorMessage error={error} /></div>}
    </Section>
  );
}

function AddMemberForm({ onCancel, onAdded }: { onCancel: () => void; onAdded: () => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AssignableWorkspaceRole>("MEMBER");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await addWorkspaceMember(email.trim(), role);
      await onAdded();
    } catch (caught) {
      setError(caught);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 border-b bg-surface-nested px-5 py-4">
      <Label htmlFor="member-email" className="text-sm text-muted-foreground">Add by email</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input id="member-email" type="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} disabled={submitting} autoFocus className="flex-1" />
        <Select value={role} onValueChange={(next) => setRole(next as AssignableWorkspaceRole)}>
          <SelectTrigger className="sm:w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            {ASSIGNABLE_ROLES.map((option) => <SelectItem key={option} value={option}>{ROLE_LABEL[option]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button type="submit" disabled={submitting || !email.trim()}>{submitting ? "Adding…" : "Add"}</Button>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting}>Cancel</Button>
      </div>
      <BillingErrorMessage error={error} />
    </form>
  );
}

function RenameDialog({ open, onOpenChange, currentName, onSaved }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentName: string;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(currentName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || trimmed === currentName) return;
    setSaving(true);
    setError(null);
    try {
      await updateCurrentWorkspace(trimmed);
      await onSaved();
      onOpenChange(false);
    } catch (caught) {
      setError(caught);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (next) { setName(currentName); setError(null); } }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit organization</DialogTitle>
          <DialogDescription>Visible to everyone in this organization.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="organization-rename">Name</Label>
            <Input id="organization-rename" value={name} onChange={(e) => setName(e.target.value)} disabled={saving} autoFocus />
          </div>
          <BillingErrorMessage error={error} />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={saving || !name.trim() || name.trim() === currentName}>{saving ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
