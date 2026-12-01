"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Asterisk, Check, ChevronDown, Loader2, Lock, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useMe } from "@/hooks/useMe";
import { usePlans } from "@/hooks/usePlans";
import { createWorkspaceWithFirstTeam } from "@/lib/workspace/create";
import { BillingErrorMessage } from "@/components/BillingNotice";
import { findPlan, firstPlanAllowingMultiple, planLimit } from "@/lib/plans";
import { cn } from "@/lib/utils";
import type { WorkspaceRole, WorkspaceSummary } from "@/types/workspace";

interface WorkspaceSwitcherProps {
  collapsed?: boolean;
}

export interface WorkspaceAllowance {
  /** Workspaces the user owns (what the server's workspace_limit counts). */
  owned: number;
  /** null = unlimited; undefined = not known yet (plans still loading or no plan). */
  limit: number | null | undefined;
  canCreate: boolean;
  /** Plan to suggest when the user's plan allows only one workspace. */
  upgradePlanName?: string;
}

/**
 * Workspace creation follows the user's own plan (they become the owner), not the plan of
 * the workspace they're viewing. The server enforces the same limit and returns 403 past it.
 */
export function useWorkspaceAllowance(workspaces: WorkspaceSummary[]): WorkspaceAllowance {
  const { user } = useMe();
  const { plans } = usePlans();
  const owned = workspaces.filter((workspace) => workspace.ownerUserId === user?.id).length;
  const plan = findPlan(plans, user?.currentPlan?.slug);
  const limit = plan ? planLimit(plan, "workspace_limit") : user && !user.currentPlan ? 0 : undefined;
  const canCreate = limit === null || (limit !== undefined && owned < limit);
  const upgrade = firstPlanAllowingMultiple(plans, "workspace_limit");
  return { owned, limit, canCreate, upgradePlanName: upgrade?.name };
}

const ROLE_LABEL: Record<WorkspaceRole, string> = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member" };

function WorkspaceTile({ name, all, className }: { name: string; all?: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/12 text-xs font-semibold text-primary", className)}
    >
      {all ? <Asterisk className="h-3.5 w-3.5" /> : name.charAt(0).toUpperCase()}
    </span>
  );
}

const ALL_WORKSPACES_LABEL = "All workspaces";

export function WorkspaceSwitcher({ collapsed = false }: WorkspaceSwitcherProps) {
  const { workspaces, activeWorkspace, isLoading, selectWorkspace, viewingAllWorkspaces, selectAllWorkspaces, refetch } = useWorkspace();
  const allowance = useWorkspaceAllowance(workspaces);
  const [createOpen, setCreateOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  // "All workspaces" is a dashboard view; every other page works on the active workspace.
  const onDashboard = pathname === "/dashboard";
  const showingAll = viewingAllWorkspaces && onDashboard;
  const canViewAll = workspaces.length > 1;

  function chooseAllWorkspaces() {
    selectAllWorkspaces();
    if (!onDashboard) router.push("/dashboard");
  }

  if (isLoading && !activeWorkspace) return <SwitcherSkeleton collapsed={collapsed} />;
  if (!activeWorkspace) {
    return (
      <CreateFirstWorkspace
        canCreate={allowance.canCreate}
        createOpen={createOpen}
        setCreateOpen={setCreateOpen}
        onCreated={refetch}
      />
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            aria-label={`Workspace: ${showingAll ? ALL_WORKSPACES_LABEL : activeWorkspace.name}. Switch workspace`}
            className={cn(
              "h-11 w-full justify-between gap-2 bg-background px-2.5 text-sidebar-foreground",
              collapsed && "h-9 w-9 justify-center p-0",
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <WorkspaceTile name={activeWorkspace.name} all={showingAll} />
              {!collapsed && <span className="truncate text-sm font-medium">{showingAll ? ALL_WORKSPACES_LABEL : activeWorkspace.name}</span>}
            </span>
            {!collapsed && <ChevronDown className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72 p-1.5">
          {canViewAll && (
            <>
              <DropdownMenuItem onSelect={chooseAllWorkspaces} className="gap-3 py-2">
                <WorkspaceTile name="" all className="h-8 w-8" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{ALL_WORKSPACES_LABEL}</span>
                  <span className="block font-mono text-xs text-muted-foreground">Dashboard overview</span>
                </span>
                {showingAll && <Check className="h-4 w-4 shrink-0 text-primary" aria-label="Current view" />}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          {workspaces.map((workspace) => (
            <DropdownMenuItem
              key={workspace.id}
              onSelect={() => selectWorkspace(workspace.id)}
              className="gap-3 py-2"
            >
              <WorkspaceTile name={workspace.name} className="h-8 w-8" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{workspace.name}</span>
                <span className="block font-mono text-xs text-muted-foreground">{ROLE_LABEL[workspace.role] ?? workspace.role}</span>
              </span>
              {!showingAll && workspace.id === activeWorkspace.id && <Check className="h-4 w-4 shrink-0 text-primary" aria-label="Current workspace" />}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <NewWorkspaceItem allowance={allowance} onCreate={() => setCreateOpen(true)} />
        </DropdownMenuContent>
      </DropdownMenu>
      <CreateWorkspaceDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={async (newWorkspaceId) => {
          await refetch();
          selectWorkspace(newWorkspaceId);
        }}
      />
    </>
  );
}

function DashedTile({ children }: { children: React.ReactNode }) {
  return (
    <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-dashed border-border-strong text-muted-foreground">
      {children}
    </span>
  );
}

/** "New workspace · 2 of 3" when allowed; otherwise a locked row that links to plans. */
function NewWorkspaceItem({ allowance, onCreate }: { allowance: WorkspaceAllowance; onCreate: () => void }) {
  const { owned, limit, canCreate, upgradePlanName } = allowance;
  const usage = limit === null || limit === undefined || limit === 0 ? null : `${owned} of ${limit}`;
  if (canCreate) {
    return (
      <DropdownMenuItem onSelect={onCreate} className="gap-3 py-2">
        <DashedTile><Plus className="h-4 w-4" /></DashedTile>
        <span className="flex-1 text-sm font-medium">New workspace</span>
        {usage && <span className="font-mono text-xs text-muted-foreground">{usage}</span>}
      </DropdownMenuItem>
    );
  }
  if (limit === undefined) return null; // plan not known yet
  const atLimitOfMultiple = limit !== null && limit > 1;
  const hint = atLimitOfMultiple
    ? `Workspace limit reached · ${usage}`
    : upgradePlanName ? `More workspaces on ${upgradePlanName}` : "Upgrade for more workspaces";
  return (
    <DropdownMenuItem asChild className="gap-3 py-2 text-muted-foreground">
      <Link href="/pricing">
        <DashedTile><Lock className="h-3.5 w-3.5" /></DashedTile>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-foreground">New workspace</span>
          <span className="block truncate text-xs">{hint}</span>
        </span>
      </Link>
    </DropdownMenuItem>
  );
}

function SwitcherSkeleton({ collapsed }: { collapsed: boolean }) {
  return (
    <div
      className={cn(
        "flex h-11 items-center gap-2 rounded-md border px-3",
        collapsed && "h-9 w-9 justify-center p-0",
      )}
    >
      <Loader2 className="h-4 w-4 animate-spin opacity-60" />
    </div>
  );
}

interface CreateFirstWorkspaceProps {
  canCreate: boolean;
  createOpen: boolean;
  setCreateOpen: (open: boolean) => void;
  onCreated: () => Promise<void>;
}

function CreateFirstWorkspace({ canCreate, createOpen, setCreateOpen, onCreated }: CreateFirstWorkspaceProps) {
  if (!canCreate) return null;
  return (
    <>
      <Button
        variant="ghost"
        onClick={() => setCreateOpen(true)}
        className="w-full justify-start gap-2 text-sidebar-foreground/80"
      >
        <Plus className="h-4 w-4" />
        <span className="text-sm">New workspace</span>
      </Button>
      <CreateWorkspaceDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={async () => {
          await onCreated();
        }}
      />
    </>
  );
}

interface CreateWorkspaceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (newWorkspaceId: string) => Promise<void> | void;
}

export function CreateWorkspaceDialog({ open, onOpenChange, onCreated }: CreateWorkspaceDialogProps) {
  const { selectWorkspace } = useWorkspace();
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState<unknown>(null);

  function reset() {
    setName("");
    setCreateError(null);
  }

  function handleClose(nextOpen: boolean) {
    onOpenChange(nextOpen);
    if (!nextOpen) reset();
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setSubmitting(true);
    setCreateError(null);
    try {
      // Also creates its first team, so the dashboard opens on "Connect a mailbox".
      const { workspaceId } = await createWorkspaceWithFirstTeam(trimmed, selectWorkspace);
      await onCreated(workspaceId);
      handleClose(false);
    } catch (caught) {
      setCreateError(caught ?? "Failed to create workspace");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create workspace</DialogTitle>
          <DialogDescription>Workspaces hold your teams and mailboxes. You&apos;ll be the owner.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="workspace-name">Name</Label>
            <Input
              id="workspace-name"
              value={name}
              onChange={(changeEvent) => setName(changeEvent.target.value)}
              placeholder="Acme Corp"
              autoFocus
              disabled={submitting}
            />
          </div>
          <BillingErrorMessage error={createError} />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => handleClose(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !name.trim()}>
              {submitting ? "Creating…" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
