"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { listWorkspaces } from "@/services/api";
import {
  getActiveWorkspaceId,
  setActiveWorkspaceId,
} from "@/lib/workspace/constants";
import { useAuth } from "@/components/AuthProvider";
import type { WorkspaceSummary } from "@/types/workspace";

interface WorkspaceContextValue {
  workspaces: WorkspaceSummary[];
  activeWorkspace: WorkspaceSummary | null;
  isLoading: boolean;
  error: string | null;
  /** keepAllWorkspaces: change the active workspace without leaving the dashboard's "All workspaces" view. */
  selectWorkspace: (workspaceId: string, options?: { keepAllWorkspaces?: boolean }) => void;
  /**
   * Dashboard-only "All workspaces" view. The active workspace stays set (every other page is
   * workspace-scoped); the dashboard reads this flag and loads every workspace's teams instead.
   * Only true when the user has more than one workspace.
   */
  viewingAllWorkspaces: boolean;
  selectAllWorkspaces: () => void;
  refetch: () => Promise<void>;
}

const ALL_WORKSPACES_STORAGE_KEY = "watchlane.dashboardAllWorkspaces";

function readAllWorkspacesPreference(): boolean {
  try {
    return window.localStorage.getItem(ALL_WORKSPACES_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeAllWorkspacesPreference(on: boolean): void {
  try {
    if (on) window.localStorage.setItem(ALL_WORKSPACES_STORAGE_KEY, "1");
    else window.localStorage.removeItem(ALL_WORKSPACES_STORAGE_KEY);
  } catch {
    // Storage blocked: the choice lasts until reload.
  }
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function chooseInitialWorkspace(
  available: WorkspaceSummary[],
  storedId: string | null,
): string | null {
  const matched = available.find((workspace) => workspace.id === storedId);
  if (matched) return matched.id;
  return available[0]?.id ?? null;
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [activeWorkspaceIdState, setActiveIdState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [allWorkspacesChosen, setAllWorkspacesChosen] = useState(false);

  const applyWorkspaces = useCallback((fetched: WorkspaceSummary[]) => {
    setWorkspaces(fetched);
    const next = chooseInitialWorkspace(fetched, getActiveWorkspaceId());
    setActiveWorkspaceId(next);
    setActiveIdState(next);
    setAllWorkspacesChosen(readAllWorkspacesPreference());
  }, []);

  const loadWorkspaces = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await listWorkspaces();
      applyWorkspaces(response.workspaces);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Failed to load workspaces");
    } finally {
      setIsLoading(false);
    }
  }, [applyWorkspaces]);

  const resetWorkspaces = useCallback(() => {
    setWorkspaces([]);
    setActiveWorkspaceId(null);
    setActiveIdState(null);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!isAuthenticated) {
      resetWorkspaces();
      return;
    }
    loadWorkspaces();
  }, [isAuthenticated, isAuthLoading, loadWorkspaces, resetWorkspaces]);

  const selectWorkspace = useCallback((workspaceId: string, options?: { keepAllWorkspaces?: boolean }) => {
    setActiveWorkspaceId(workspaceId);
    setActiveIdState(workspaceId);
    if (options?.keepAllWorkspaces) return;
    setAllWorkspacesChosen(false);
    writeAllWorkspacesPreference(false);
  }, []);

  const selectAllWorkspaces = useCallback(() => {
    setAllWorkspacesChosen(true);
    writeAllWorkspacesPreference(true);
  }, []);

  const activeWorkspace =
    workspaces.find((workspace) => workspace.id === activeWorkspaceIdState) ?? null;

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        isLoading,
        error,
        selectWorkspace,
        viewingAllWorkspaces: allWorkspacesChosen && workspaces.length > 1,
        selectAllWorkspaces,
        refetch: loadWorkspaces,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used within a WorkspaceProvider");
  return context;
}
