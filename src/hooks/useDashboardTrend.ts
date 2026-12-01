"use client";

import { useEffect, useState } from "react";
import { getAggregateDashboard, getCoverageMetrics } from "@/services/api";
import { getTrendBuckets, type DatePreset } from "@/lib/date-presets";

/** A point per slice of the selected range; null where there was nothing to measure. */
export type TrendSeries = (number | null)[];

export interface DashboardTrend {
  responseMinutes: TrendSeries;
  compliance: TrendSeries;
  /** Per-team SLA compliance, keyed by team id. */
  teamCompliance: Record<string, TrendSeries>;
}

const EMPTY: DashboardTrend = { responseMinutes: [], compliance: [], teamCompliance: {} };

async function loadTrend(preset: DatePreset, teamIds: string[], allWorkspaces: boolean): Promise<DashboardTrend> {
  const buckets = getTrendBuckets(preset);
  const results = await Promise.all(
    buckets.map((range) =>
      Promise.all([
        getAggregateDashboard(range, { allWorkspaces }).catch(() => null),
        getCoverageMetrics(range).catch(() => []),
      ]),
    ),
  );
  const teamCompliance: Record<string, TrendSeries> = Object.fromEntries(teamIds.map((id) => [id, []]));
  const responseMinutes: TrendSeries = [];
  const compliance: TrendSeries = [];
  for (const [aggregate, coverage] of results) {
    const inScope = coverage.filter((row) => teamIds.includes(row.teamId));
    const measured = inScope.some((row) => row.totalInbound > 0);
    responseMinutes.push(aggregate && aggregate.avgResponseMinutes > 0 ? aggregate.avgResponseMinutes : null);
    compliance.push(aggregate && measured ? aggregate.slaCompliancePercent : null);
    for (const id of teamIds) {
      const row = inScope.find((candidate) => candidate.teamId === id);
      teamCompliance[id].push(row && row.totalInbound > 0 ? row.compliancePercent : null);
    }
  }
  return { responseMinutes, compliance, teamCompliance };
}

/**
 * Sparkline data for the selected range, built from the existing aggregate and coverage
 * endpoints, one request pair per slice. A daily-series endpoint would replace this.
 */
export function useDashboardTrend(preset: DatePreset, teamIds: string[], allWorkspaces: boolean): DashboardTrend {
  const teamKey = teamIds.join("|");
  const requestKey = `${preset}#${allWorkspaces}#${teamKey}`;
  const [loaded, setLoaded] = useState<{ key: string | null; trend: DashboardTrend }>({ key: null, trend: EMPTY });

  useEffect(() => {
    if (!teamKey) return;
    let cancelled = false;
    loadTrend(preset, teamKey.split("|"), allWorkspaces)
      .then((trend) => { if (!cancelled) setLoaded({ key: requestKey, trend }); })
      .catch(() => { if (!cancelled) setLoaded({ key: requestKey, trend: EMPTY }); });
    return () => { cancelled = true; };
  }, [preset, allWorkspaces, teamKey, requestKey]);

  return loaded.key === requestKey ? loaded.trend : EMPTY;
}
