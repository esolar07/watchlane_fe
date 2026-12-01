"use client";

import { useRouter } from "next/navigation";
import { ChevronRight, LayoutDashboard, MoreHorizontal, Settings, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BillingErrorMessage } from "@/components/BillingNotice";
import { MicrosoftLogo } from "@/components/auth/AuthLayout";
import { useConnectMailbox } from "@/hooks/useConnectMailbox";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useWorkspacesOverview, workspaceViewPath, type WorkspaceOverview } from "@/hooks/useWorkspacesOverview";
import { cn } from "@/lib/utils";

const TILE_TONES = ["bg-primary/12", "bg-info/12", "bg-success/12", "bg-destructive/10", "bg-warning/12"];

function relativeTime(iso: string | null): string {
  if (!iso) return "—";
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function plural(count: number, word: string): string {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

function summaryLine(overviews: WorkspaceOverview[]): string {
  const connected = overviews.reduce((sum, overview) => sum + (overview.mailboxes ?? 0), 0);
  const limits = overviews.map((overview) => overview.mailboxLimit);
  const allFinite = limits.length > 0 && limits.every((limit) => typeof limit === "number");
  const total = allFinite ? (limits as number[]).reduce((sum, limit) => sum + limit, 0) : null;
  return `${plural(overviews.length, "workspace")} · ${connected} ${connected === 1 ? "mailbox" : "mailboxes"} connected${total !== null ? ` of ${total}` : ""}`;
}

export default function WorkspacesPage() {
  const { overviews, isLoading } = useWorkspacesOverview();
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[21px] font-semibold tracking-[-0.02em]">Workspaces</h1>
        <p className="mt-1 text-muted-foreground">{isLoading ? " " : summaryLine(overviews)}</p>
      </div>
      {isLoading ? (
        <div className="flex justify-center py-24">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {overviews.map((overview, index) => (
            <WorkspaceCard key={overview.workspace.id} overview={overview} tone={TILE_TONES[index % TILE_TONES.length]} />
          ))}
        </div>
      )}
    </div>
  );
}

function WorkspaceCard({ overview, tone }: { overview: WorkspaceOverview; tone: string }) {
  const router = useRouter();
  const { activeWorkspace, selectWorkspace } = useWorkspace();
  const { connectingTeamId, connectError, connectMailbox } = useConnectMailbox();
  const { workspace, teams, memberCount, mailboxes, mailboxLimit, lastActivityAt } = overview;
  const viewPath = workspaceViewPath(overview);
  const connected = (mailboxes ?? 0) > 0;
  const isActive = activeWorkspace?.id === workspace.id;

  /** Every workspace page works on the active workspace, so switch before navigating. */
  function openIn(path: string) {
    if (!isActive) selectWorkspace(workspace.id);
    router.push(path);
  }

  function connect() {
    if (!isActive) selectWorkspace(workspace.id);
    if (teams.length === 1) connectMailbox(teams[0].id);
    else router.push("/teams");
  }

  return (
    <article className="flex flex-col gap-5 rounded-lg border bg-card p-6 text-card-foreground">
      <header className="flex items-start gap-4">
        <span aria-hidden="true" className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-lg font-semibold text-primary", tone)}>
          {workspace.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold">{workspace.name}</h2>
          <p className="text-sm text-muted-foreground">
            {memberCount === null ? "Members unavailable" : plural(memberCount, "member")}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label={`${workspace.name} options`}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onSelect={() => openIn("/dashboard")}>
              <LayoutDashboard className="mr-2 h-4 w-4" aria-hidden="true" />Dashboard
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openIn("/teams")}>
              <Users className="mr-2 h-4 w-4" aria-hidden="true" />Teams
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openIn(overview.primaryTeamId ? `/teams/${overview.primaryTeamId}` : "/workspace/settings")}>
              <Settings className="mr-2 h-4 w-4" aria-hidden="true" />Settings
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <span
        className={cn(
          "inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-sm font-medium",
          connected ? "bg-success/12 text-success" : "border bg-muted text-muted-foreground",
        )}
      >
        <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", connected ? "bg-success" : "bg-muted-foreground")} />
        {connected ? "Mailbox connected" : "Not connected"}
      </span>

      <dl className="grid grid-cols-2 gap-4 rounded-lg border bg-surface-nested p-4">
        <div>
          <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Mailboxes</dt>
          <dd className="mt-1 font-mono text-xl font-bold tabular-nums">
            {mailboxes ?? "—"}
            {typeof mailboxLimit === "number" && <span>/{mailboxLimit}</span>}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Last activity</dt>
          <dd className="mt-1 font-mono">{relativeTime(lastActivityAt)}</dd>
        </div>
      </dl>

      <div className="mt-auto space-y-2">
        {connected ? (
          <Button variant="outline" className="w-full" onClick={() => openIn(viewPath)}>
            View workspace
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button className="w-full" onClick={connect} disabled={connectingTeamId !== null}>
            <MicrosoftLogo />
            {connectingTeamId ? "Redirecting…" : "Connect mailbox"}
          </Button>
        )}
        <BillingErrorMessage error={connectError} />
      </div>
    </article>
  );
}
