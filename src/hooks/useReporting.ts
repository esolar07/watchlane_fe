"use client";

import { useEffect, useRef, useState } from "react";
import { useWorkspace } from "@/hooks/useWorkspace";
import {
  getMailboxReport,
  getMailboxReports,
  getReportSettings,
  getWeeklyReport,
  listWeeklyReports,
} from "@/services/api";
import { periodKey, toWindowQuery, type ReportPeriod } from "@/lib/reporting";
import type { MailboxType, WeeklyReportFilters } from "@/types/reporting";

export interface ResourceState<T> {
  data: T | null;
  /** The thrown value (usually an ApiError), so pages can tell 402/403/404 apart. */
  error: unknown;
  /** True until the current request settles (including refetches). */
  isLoading: boolean;
  refetch: () => void;
  /** Replace the data locally, e.g. with a mutation's response. */
  setData: (next: T) => void;
}

interface Loaded<T> {
  key: string | null;
  data: T | null;
  error: unknown;
}

/**
 * Loads `load()` whenever `key` changes (or on refetch). Results for an older key are dropped, and
 * every request is tied to the active workspace so switching workspaces reloads. A null key skips.
 */
export function useApiResource<T>(key: string | null, load: () => Promise<T>): ResourceState<T> {
  const { activeWorkspace } = useWorkspace();
  const [reloadToken, setReloadToken] = useState(0);
  const [loaded, setLoaded] = useState<Loaded<T>>({ key: null, data: null, error: null });
  const loadRef = useRef(load);
  useEffect(() => { loadRef.current = load; });
  const requestKey = key === null || !activeWorkspace ? null : `${activeWorkspace.id}#${key}#${reloadToken}`;

  useEffect(() => {
    if (requestKey === null) return;
    let cancelled = false;
    loadRef.current()
      .then((data) => { if (!cancelled) setLoaded({ key: requestKey, data, error: null }); })
      .catch((error: unknown) => { if (!cancelled) setLoaded({ key: requestKey, data: null, error }); });
    return () => { cancelled = true; };
  }, [requestKey]);

  const settled = loaded.key === requestKey;
  // Keep showing the previous data while a refetch for the same resource is in flight.
  const sameResource = loaded.key !== null && requestKey !== null && stripToken(loaded.key) === stripToken(requestKey);
  return {
    data: settled || sameResource ? loaded.data : null,
    error: settled ? loaded.error : null,
    isLoading: requestKey !== null && !settled,
    refetch: () => setReloadToken((token) => token + 1),
    setData: (data: T) => { if (requestKey) setLoaded({ key: requestKey, data, error: null }); },
  };
}

function stripToken(key: string): string {
  return key.slice(0, key.lastIndexOf("#"));
}

export function useMailboxReports(period: ReportPeriod, mailboxType: MailboxType | undefined) {
  return useApiResource(`mailboxes#${periodKey(period)}#${mailboxType ?? "all"}`, () =>
    getMailboxReports(toWindowQuery(period), mailboxType),
  );
}

export function useMailboxReport(mailboxId: string, period: ReportPeriod, folderId?: string) {
  return useApiResource(`mailbox#${mailboxId}#${periodKey(period)}#${folderId ?? ""}`, () =>
    getMailboxReport(mailboxId, toWindowQuery(period), folderId),
  );
}

export function useWeeklyReports(filters: WeeklyReportFilters) {
  return useApiResource(`weekly#${JSON.stringify(filters)}`, () => listWeeklyReports(filters));
}

export function useWeeklyReport(reportId: string) {
  return useApiResource(`weekly-report#${reportId}`, () => getWeeklyReport(reportId));
}

export function useReportSettings(enabled: boolean) {
  return useApiResource(enabled ? "report-settings" : null, getReportSettings);
}
