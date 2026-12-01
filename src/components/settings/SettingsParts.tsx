"use client";

import { useState } from "react";
import Link from "next/link";
import { FolderTree, Mail, Trash2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BillingErrorMessage } from "@/components/BillingNotice";
import { MicrosoftLogo } from "@/components/auth/AuthLayout";
import { removeEmailAccount } from "@/services/api";
import { cn } from "@/lib/utils";
import type { EmailAccount } from "@/types/email-account";
import type { WorkspaceRole } from "@/types/workspace";

// Building blocks shared by the workspace settings page and the team Settings tab.

const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
export const ROLE_LABEL: Record<WorkspaceRole, string> = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member" };

export function initials(nameOrEmail: string): string {
  const parts = nameOrEmail.split(/[\s@.]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function Section({ title, description, icon: Icon, action, id, children }: {
  title: string;
  description: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  id?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 overflow-hidden rounded-lg border bg-card text-card-foreground">
      <header className="flex items-start justify-between gap-4 border-b px-4 py-3.5">
        <div>
          <h2 className="flex items-center gap-2 text-[13px] font-semibold tracking-[-0.01em]">
            {Icon && <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />}
            {title}
          </h2>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function Pill({ tone, children }: { tone: "success" | "primary" | "muted"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        tone === "success" && "bg-success/12 text-success",
        tone === "primary" && "bg-primary/12 text-primary",
        tone === "muted" && "border text-muted-foreground",
      )}
    >
      {tone === "success" && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />}
      {children}
    </span>
  );
}

export function MemberRow({ name, email, role, hasOwnMailbox, actions }: {
  name: string | null;
  email: string;
  role: WorkspaceRole;
  hasOwnMailbox: boolean;
  actions?: React.ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-3.5">
      <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
        {initials(name || email)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{name || email}</p>
        <p className="truncate font-mono text-sm text-muted-foreground">{email}</p>
      </div>
      {hasOwnMailbox && <Pill tone="success">Own mailbox connected</Pill>}
      <Pill tone={role === "OWNER" ? "primary" : "muted"}>{ROLE_LABEL[role]}</Pill>
      {actions}
    </li>
  );
}

export function MailboxesSection({ accounts, teams, canManage, myEmail, onRemoved, foldersHref, emptyAction }: {
  accounts: EmailAccount[];
  teams: { id: string }[];
  canManage: boolean;
  myEmail: string | undefined;
  onRemoved: () => void;
  /** When set, each Outlook mailbox gets a "Manage folders" link. */
  foldersHref?: (account: EmailAccount) => string;
  /** Replaces the default "Connect one" link when there are no mailboxes. */
  emptyAction?: React.ReactNode;
}) {
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);

  async function remove(account: EmailAccount) {
    if (!window.confirm(`Remove ${account.emailAddress}? Watchlane stops monitoring it and its tracked data is deleted.`)) return;
    setRemovingId(account.id);
    setError(null);
    try {
      await removeEmailAccount(account.id);
      onRemoved();
    } catch (caught) {
      setError(caught);
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <Section icon={Mail} title="Mailboxes" description="Connected mailboxes in this organization.">
      {accounts.length === 0 ? (
        <p className="px-5 py-5 text-sm text-muted-foreground">
          No mailboxes connected yet.{" "}
          {emptyAction ?? (teams.length > 0 && <Link href="/dashboard" className="text-primary hover:underline">Connect one</Link>)}
        </p>
      ) : (
        <ul className="divide-y">
          {accounts.map((account) => {
            const mayRemove = canManage || account.emailAddress.toLowerCase() === myEmail?.toLowerCase();
            return (
              <li key={account.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <MicrosoftLogo />
                <span className="min-w-0 flex-1 truncate font-mono">{account.emailAddress}</span>
                <span className="hidden sm:block"><Pill tone="success">Connected</Pill></span>
                {foldersHref && account.provider === "microsoft" && (
                  <Button asChild variant="ghost" size="sm">
                    <Link href={foldersHref(account)}>
                      <FolderTree className="h-4 w-4" aria-hidden="true" />Manage folders
                    </Link>
                  </Button>
                )}
                {mayRemove ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => remove(account)}
                    disabled={removingId !== null}
                    className="border-destructive/30 text-destructive hover:bg-destructive/8 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    {removingId === account.id ? "Removing…" : "Remove mailbox"}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {Boolean(error) && <div className="px-5 pb-4"><BillingErrorMessage error={error} /></div>}
    </Section>
  );
}

/** No delete-organization endpoint yet, so this requests deletion from the Watchlane team. */
export function DangerZone({ name, mailboxCount }: { name: string; mailboxCount: number }) {
  const href = CONTACT_EMAIL
    ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Delete Watchlane organization: ${name}`)}`
    : null;
  return (
    <Section title="Danger zone" description="Irreversible actions for this organization.">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5">
        <div className="max-w-2xl">
          <p className="font-medium">Delete organization</p>
          <p className="text-sm text-muted-foreground">
            Permanently deletes {name} with all its mailboxes, threads, messages, evaluations, alerts, folders and monitoring rules.
            Frees 1 organization slot and {mailboxCount} mailbox {mailboxCount === 1 ? "slot" : "slots"}. Cannot be undone.
          </p>
        </div>
        {href ? (
          <Button asChild variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/8 hover:text-destructive">
            <a href={href}><Trash2 className="h-4 w-4" aria-hidden="true" />Request deletion</a>
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">Contact the Watchlane team to delete this organization.</p>
        )}
      </div>
    </Section>
  );
}

