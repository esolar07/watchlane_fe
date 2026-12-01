"use client";

import { useEffect, useState } from "react";
import { getAggregateDashboard, getCoverageMetrics } from "@/services/api";
import { getDateRange, getPreviousRange, type DatePreset, type DateRange } from "@/lib/date-presets";
import type { AggregateDashboard, CoverageMetrics } from "@/types/dashboard";

export interface PeriodData {
  aggregate: AggregateDashboard;
  /** Only the active workspace's teams (the endpoint returns every team the user is in). */
  coverage: CoverageMetrics[];
}

interface LoadedPeriod {
  /** The request these results answer; loading while it differs from the current request. */
  key: string | null;
  /** Teams the results were loaded for; results for other teams (another workspace) are never shown. */
  teamKey: string | null;
  current: PeriodData | null;
  /** null when comparison is off (history too short) or failed to load. */
  previous: PeriodData | null;
  error: string | null;
}

async function loadPeriod(range: DateRange, teamIds: Set<string>, allWorkspaces: boolean): Promise<PeriodData> {
  const [aggregate, coverage] = await Promise.all([getAggregateDashboard(range, { allWorkspaces }), getCoverageMetrics(range)]);
  return { aggregate, coverage: coverage.filter((row) => teamIds.has(row.teamId)) };
}

async function loadDashboard(preset: DatePreset, teamKey: string, comparePrevious: boolean, allWorkspaces: boolean) {
  const ids = new Set(teamKey.split("|").filter(Boolean));
  const [current, previous] = await Promise.all([
    loadPeriod(getDateRange(preset), ids, allWorkspaces),
    comparePrevious ? loadPeriod(getPreviousRange(preset), ids, allWorkspaces).catch(() => null) : Promise.resolve(null),
  ]);
  return { current, previous };
}

/** Aggregate + per-team coverage for the selected period, and the period before it for comparisons. */
export function useDashboardPeriod(preset: DatePreset, teamIds: string[], comparePrevious: boolean, allWorkspaces = false) {
  const [reloadToken, setReloadToken] = useState(0);
  const [loaded, setLoaded] = useState<LoadedPeriod>({ key: null, teamKey: null, current: null, previous: null, error: null });
  const teamKey = teamIds.join("|");
  const scopeKey = `${allWorkspaces ? "all" : "one"}#${teamKey}`;
  const requestKey = `${preset}#${scopeKey}#${comparePrevious}#${reloadToken}`;
  // A workspace with no teams has nothing to load (and the aggregate endpoint answers 403 for it).
  const hasTeams = teamKey !== "";

  useEffect(() => {
    if (!hasTeams) return;
    let cancelled = false;
    loadDashboard(preset, teamKey, comparePrevious, allWorkspaces)
      .then(({ current, previous }) => {
        if (!cancelled) setLoaded({ key: requestKey, teamKey: scopeKey, current, previous, error: null });
      })
      .catch((caught: unknown) => {
        const error = caught instanceof Error ? caught.message : "Failed to load dashboard";
        if (!cancelled) setLoaded({ key: requestKey, teamKey: scopeKey, current: null, previous: null, error });
      });
    return () => { cancelled = true; };
  }, [preset, teamKey, comparePrevious, allWorkspaces, scopeKey, requestKey, hasTeams]);

  if (!hasTeams) {
    return { current: null, previous: null, error: null, isLoading: false, refetch: () => setReloadToken((token) => token + 1) };
  }
  const sameTeams = loaded.teamKey === scopeKey;
  return {
    current: sameTeams ? loaded.current : null,
    previous: sameTeams ? loaded.previous : null,
    error: sameTeams ? loaded.error : null,
    isLoading: loaded.key !== requestKey,
    refetch: () => setReloadToken((token) => token + 1),
  };
}
