"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertOctagon, Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TeamTabNav } from "@/components/team-tab-nav";
import { getEmailAccounts, getTeam } from "@/services/api";
import { useEntitlements } from "@/hooks/useEntitlements";
import { useConnectMailbox } from "@/hooks/useConnectMailbox";
import { MailboxInvitePanel } from "@/components/MailboxInvitePanel";
import { MailboxesSection } from "@/components/settings/SettingsParts";
import { useMe } from "@/hooks/useMe";
import { BillingErrorMessage, LimitReachedHint } from "@/components/BillingNotice";
import type { EmailAccount } from "@/types/email-account";
import type { TeamRole } from "@/types/team";

export default function TeamEmailAccountsPage() {
  const params = useParams<{ teamId: string }>();
  const teamId = params?.teamId ?? "";
  const { user } = useMe();
  const { isWithinLimit } = useEntitlements();
  const canConnect = isWithinLimit("mailbox_limit");
  const teamRole = useTeamRole(teamId);
  const canManage = teamRole === "OWNER" || teamRole === "ADMIN";
  const [accounts, setAccounts] = useState<EmailAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const { connectingTeamId, connectError, connectMailbox } = useConnectMailbox();
  const connecting = connectingTeamId === teamId;

  useEffect(() => {
    if (!teamId) return;
    let cancelled = false;
    getEmailAccounts(teamId)
      .then((rows) => {
        if (cancelled) return;
        setAccounts(rows);
        setLoadError(null);
      })
      .catch((caught) => {
        if (cancelled) return;
        setLoadError(caught instanceof Error ? caught.message : "Failed to load accounts");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [teamId, reloadToken]);

  const connectButton = canConnect ? (
    <Button size="sm" disabled={connecting} onClick={() => connectMailbox(teamId)}>
      <Plus className="mr-2 h-4 w-4" />
      {connecting ? "Connecting…" : "Connect mailbox"}
    </Button>
  ) : null;

  return (
    <div className="space-y-6">
      <TeamTabNav teamId={teamId} rightSlot={connectButton} />

      <LimitReachedHint feature="mailbox_limit" />
      <BillingErrorMessage error={connectError} />

      {isLoading ? (
        <LoadingState />
      ) : loadError ? (
        <ErrorCard message={loadError} />
      ) : (
        <MailboxesSection
          accounts={accounts}
          teams={[{ id: teamId }]}
          canManage={canManage}
          myEmail={user?.email}
          onRemoved={() => setReloadToken((token) => token + 1)}
          foldersHref={(account) => `/teams/${teamId}/email-accounts/${account.id}/folders`}
          emptyAction={canConnect ? (
            <button type="button" onClick={() => connectMailbox(teamId)} className="text-primary hover:underline">
              Connect one
            </button>
          ) : null}
        />
      )}

      {canManage && <MailboxInvitePanel teamId={teamId} />}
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

function ErrorCard({ message }: { message: string }) {
  return (
    <Card className="border-destructive/30 bg-destructive/5">
      <CardContent className="flex items-center gap-3 py-6">
        <AlertOctagon className="h-5 w-5 shrink-0 text-destructive" />
        <p className="text-sm text-destructive">{message}</p>
      </CardContent>
    </Card>
  );
}

function useTeamRole(teamId: string): TeamRole | null {
  const [role, setRole] = useState<TeamRole | null>(null);
  useEffect(() => {
    if (!teamId) return;
    let cancelled = false;
    getTeam(teamId)
      .then((team) => { if (!cancelled) setRole(team.role); })
      .catch(() => { if (!cancelled) setRole(null); });
    return () => { cancelled = true; };
  }, [teamId]);
  return role;
}
