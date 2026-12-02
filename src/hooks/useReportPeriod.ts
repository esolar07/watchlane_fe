"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DEFAULT_REPORT_PERIOD, DEFAULT_REPORT_PRESET, REPORT_PRESETS, type ReportPeriod } from "@/lib/reporting";
import type { ReportPeriodPreset } from "@/types/reporting";

const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function readReportPeriod(params: URLSearchParams): ReportPeriod {
  const from = params.get("from");
  const to = params.get("to");
  if (from && to && CALENDAR_DATE.test(from) && CALENDAR_DATE.test(to) && from <= to) {
    return { kind: "custom", startDate: from, endDate: to };
  }
  const preset = params.get("period");
  if (preset && REPORT_PRESETS.includes(preset as ReportPeriodPreset)) return { kind: "preset", preset: preset as ReportPeriodPreset };
  return DEFAULT_REPORT_PERIOD;
}

/** Query string for a period, e.g. to carry the list's period into a mailbox's detail page. */
export function reportPeriodQuery(period: ReportPeriod): string {
  const params = new URLSearchParams();
  writeReportPeriod(params, period);
  const text = params.toString();
  return text ? `?${text}` : "";
}

function writeReportPeriod(params: URLSearchParams, period: ReportPeriod): void {
  params.delete("period");
  params.delete("from");
  params.delete("to");
  if (period.kind === "custom") {
    params.set("from", period.startDate);
    params.set("to", period.endDate);
  } else if (period.preset !== DEFAULT_REPORT_PRESET) {
    params.set("period", period.preset);
  }
}

/**
 * The selected period, kept in the URL (?period=90d or ?from=…&to=…) so it survives the trip to a
 * mailbox and back. Other query params are preserved. Needs a Suspense boundary (useSearchParams).
 */
export function useReportPeriod(): [ReportPeriod, (next: ReportPeriod) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const period = readReportPeriod(new URLSearchParams(params.toString()));
  const setPeriod = useCallback((next: ReportPeriod) => {
    const updated = new URLSearchParams(params.toString());
    writeReportPeriod(updated, next);
    const query = updated.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [params, pathname, router]);
  return [period, setPeriod];
}
