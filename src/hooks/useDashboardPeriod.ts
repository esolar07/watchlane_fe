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
  current: PeriodData | null;
  /** null when comparison is off (history too short) or failed to load. */
  previous: PeriodData | null;
  error: string | null;
}

async function loadPeriod(range: DateRange, teamIds: Set<string>): Promise<PeriodData> {
  const [aggregate, coverage] = await Promise.all([getAggregateDashboard(range), getCoverageMetrics(range)]);
  return { aggregate, coverage: coverage.filter((row) => teamIds.has(row.teamId)) };
}

async function loadDashboard(preset: DatePreset, teamKey: string, comparePrevious: boolean) {
  const ids = new Set(teamKey.split("|").filter(Boolean));
  const [current, previous] = await Promise.all([
    loadPeriod(getDateRange(preset), ids),
    comparePrevious ? loadPeriod(getPreviousRange(preset), ids).catch(() => null) : Promise.resolve(null),
  ]);
  return { current, previous };
}

/** Aggregate + per-team coverage for the selected period, and the period before it for comparisons. */
export function useDashboardPeriod(preset: DatePreset, teamIds: string[], comparePrevious: boolean) {
  const [reloadToken, setReloadToken] = useState(0);
  const [loaded, setLoaded] = useState<LoadedPeriod>({ key: null, current: null, previous: null, error: null });
  const teamKey = teamIds.join("|");
  const requestKey = `${preset}#${teamKey}#${comparePrevious}#${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    loadDashboard(preset, teamKey, comparePrevious)
      .then(({ current, previous }) => {
        if (!cancelled) setLoaded({ key: requestKey, current, previous, error: null });
      })
      .catch((caught: unknown) => {
        const error = caught instanceof Error ? caught.message : "Failed to load dashboard";
        if (!cancelled) setLoaded({ key: requestKey, current: null, previous: null, error });
      });
    return () => { cancelled = true; };
  }, [preset, teamKey, comparePrevious, requestKey]);

  return {
    current: loaded.current,
    previous: loaded.previous,
    error: loaded.error,
    isLoading: loaded.key !== requestKey,
    refetch: () => setReloadToken((token) => token + 1),
  };
}
