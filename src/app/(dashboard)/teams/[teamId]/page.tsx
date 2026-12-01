"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronRight,
  Settings,
  Building2,
  Check,
  Copy,
  RefreshCw,
  Users,
  Link as LinkIcon,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getEmailAccounts,
  getTeam,
  updateTeam,
  regenerateInviteCode,
} from "@/services/api";
import type { EmailAccount } from "@/types/email-account";
import type { TeamDetail } from "@/types/team";
import { useWorkspace } from "@/hooks/useWorkspace";
import { formatMinutes } from "@/lib/utils";
import { DangerZone, MemberRow, Pill, ROLE_LABEL, Section } from "@/components/settings/SettingsParts";
import { TeamTabNav } from "@/components/team-tab-nav";


function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function OrganizationSettingsPage() {
  const params = useParams<{ teamId: string }>();
  const router = useRouter();
  const teamId = params?.teamId ?? "";

  const [team, setTeam] = useState<TeamDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editSlaEnabled, setEditSlaEnabled] = useState(false);
  const [editSlaMinutes, setEditSlaMinutes] = useState(120);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const { workspaces } = useWorkspace();
  // Only for the Danger zone's slot count; the mailbox list itself is on the Email accounts tab.
  const [accounts, setAccounts] = useState<EmailAccount[]>([]);

  useEffect(() => {
    if (!teamId) return;
    let cancelled = false;
    getEmailAccounts(teamId)
      .then((list) => { if (!cancelled) setAccounts(list); })
      .catch(() => { if (!cancelled) setAccounts([]); });
    return () => { cancelled = true; };
  }, [teamId]);

  useEffect(() => {
    if (!teamId) return;
    getTeam(teamId)
      .then((data) => {
        setTeam(data);
        setEditName(data.name);
        setEditSlaEnabled(data.settings.slaEnabled);
        setEditSlaMinutes(data.settings.slaMinutes);
      })
      .catch((err) => {
        if (
          err instanceof Error &&
          err.message === "Team not found"
        ) {
          setNotFound(true);
        }
      })
      .finally(() => setIsLoading(false));
  }, [teamId]);

  const canEdit = team?.role === "OWNER" || team?.role === "ADMIN";

  function startEditing() {
    if (!team) return;
    setEditName(team.name);
    setEditSlaEnabled(team.settings.slaEnabled);
    setEditSlaMinutes(team.settings.slaMinutes);
    setError("");
    setIsEditing(true);
  }

  function cancelEditing() {
    setIsEditing(false);
    setError("");
  }

  async function handleSave() {
    if (!team || !teamId) return;
    const trimmed = editName.trim();
    if (!trimmed) {
      setError("Team name is required.");
      return;
    }

    setError("");
    setIsSaving(true);
    try {
      const updated = await updateTeam(teamId, {
        name: trimmed,
        settings: {
          slaEnabled: editSlaEnabled,
          slaMinutes: editSlaMinutes,
        },
      });
      setTeam(updated);
      setIsEditing(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  }

  const inviteLink = team?.inviteCode
    ? `${window.location.origin}/invite?code=${team.inviteCode}`
    : null;

  async function copyInviteLink() {
    if (!inviteLink) return;
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleRegenerateInvite() {
    if (!teamId) return;
    setIsRegenerating(true);
    try {
      const updated = await regenerateInviteCode(teamId);
      setTeam(updated);
    } catch {
      // silently fail — user can retry
    } finally {
      setIsRegenerating(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (notFound || !team) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <Building2 className="h-12 w-12 text-muted-foreground" />
        <h2 className="text-lg font-semibold">Team not found</h2>
        <p className="text-sm text-muted-foreground">
          The team you&apos;re looking for doesn&apos;t exist or you
          don&apos;t have access.
        </p>
        <Button
          variant="outline"
          onClick={() => router.push("/dashboard")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to dashboard
        </Button>
      </div>
    );
  }

  const workspace = workspaces.find((candidate) => candidate.id === team.workspaceId);
  const slaEnabled = isEditing ? editSlaEnabled : team.settings.slaEnabled;

  return (
    <div className="space-y-6">
      {/* ── Breadcrumb ── */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/workspace" className="hover:text-foreground">Organizations</Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{workspace?.name ?? team.name}</span>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-medium text-foreground">Settings</span>
      </nav>

      {/* ── Header ── */}
      <div className="flex items-start gap-4">
        <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-lg font-semibold text-primary">
          {team.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[21px] font-semibold tracking-[-0.02em]">{team.name}</h1>
          <p className="text-muted-foreground">Created {formatDate(team.createdAt)}</p>
        </div>
        {canEdit && !isEditing && (
          <Button variant="outline" onClick={startEditing}>
            <Settings className="h-4 w-4" aria-hidden="true" />
            Edit
          </Button>
        )}
      </div>

      {/* ── Tab nav ── */}
      <TeamTabNav teamId={teamId} />

      {/* ── Details + SLA ── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Organization details" description="General information about this organization.">
          <div className="space-y-4 px-5 py-5">
            {isEditing ? (
              <div className="grid gap-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input id="edit-name" value={editName} onChange={(e) => setEditName(e.target.value)} disabled={isSaving} autoFocus />
              </div>
            ) : (
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="mt-1 text-lg font-medium">{team.name}</p>
              </div>
            )}
            <div>
              <p className="text-sm text-muted-foreground">Your role</p>
              <div className="mt-1">
                <Pill tone={team.role === "OWNER" ? "primary" : "muted"}>{ROLE_LABEL[team.role]}</Pill>
              </div>
            </div>
          </div>
        </Section>

        <Section title="SLA settings" description="Configure service level agreement tracking.">
          <div className="space-y-4 px-5 py-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">SLA tracking</p>
                <p className="text-sm text-muted-foreground">Monitor response time against your SLA target.</p>
              </div>
              {isEditing ? (
                <Switch checked={editSlaEnabled} onCheckedChange={setEditSlaEnabled} disabled={isSaving} aria-label="SLA tracking" />
              ) : (
                <Pill tone={team.settings.slaEnabled ? "success" : "muted"}>{team.settings.slaEnabled ? "Enabled" : "Disabled"}</Pill>
              )}
            </div>

            {slaEnabled && (
              <div className="flex items-center justify-between gap-3 border-t pt-4 text-sm">
                <span className="text-muted-foreground">Response target</span>
                {isEditing ? (
                  <span className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={1}
                      value={editSlaMinutes}
                      onChange={(e) => setEditSlaMinutes(Number(e.target.value))}
                      disabled={isSaving}
                      className="h-9 w-24"
                      aria-label="Response target in minutes"
                    />
                    <span className="text-muted-foreground">minutes</span>
                  </span>
                ) : (
                  <span className="font-mono">{formatMinutes(team.settings.slaMinutes)}</span>
                )}
              </div>
            )}

            {error && <p className="text-sm text-destructive" role="alert">{error}</p>}

            {isEditing && (
              <div className="flex gap-2 pt-2">
                <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "Saving…" : "Save changes"}</Button>
                <Button variant="outline" onClick={cancelEditing} disabled={isSaving}>Cancel</Button>
              </div>
            )}
          </div>
        </Section>
      </div>

      {/* ── Members ── */}
      {canEdit && (
        <Section id="members" icon={Users} title="Team members" description="People who belong to this organization.">
          {!team.members || team.members.length === 0 ? (
            <p className="px-5 py-5 text-sm text-muted-foreground">No members yet. Share the invite link to add team members.</p>
          ) : (
            <ul className="divide-y">
              {team.members.map((member) => (
                <MemberRow
                  key={member.email}
                  name={member.name}
                  email={member.email}
                  role={member.role}
                  hasOwnMailbox={member.mailboxConnected}
                />
              ))}
            </ul>
          )}
        </Section>
      )}

      {/* Mailboxes and mailbox invite links live on the Email accounts tab. */}

      {/* ── Team invite link — OWNER/ADMIN only ── */}
      {canEdit && inviteLink && (
        <Section icon={LinkIcon} title="Team invite link" description="Share this link to invite new members to your team. Anyone with the link can join as a member.">
          <div className="space-y-4 px-5 py-5">
            <div className="flex items-center gap-2">
              <Input readOnly value={inviteLink} className="font-mono text-sm" aria-label="Team invite link" />
              <Button variant="outline" size="icon" onClick={copyInviteLink} className="shrink-0" aria-label="Copy invite link">
                {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Regenerating will invalidate the current link.</p>
              <Button variant="ghost" size="sm" onClick={handleRegenerateInvite} disabled={isRegenerating}>
                <RefreshCw className={`mr-2 h-3.5 w-3.5 ${isRegenerating ? "animate-spin" : ""}`} />
                {isRegenerating ? "Regenerating..." : "Regenerate"}
              </Button>
            </div>
          </div>
        </Section>
      )}

      {/* ── Danger zone — the organization's owner only ── */}
      {workspace?.role === "OWNER" && <DangerZone name={workspace.name} mailboxCount={accounts.length} />}
    </div>
  );
}
