import type { KpiDelta } from "@/components/dashboard/KpiCard";
import type { ComparedMetricKey, PeriodComparison, ReportPeriodPreset, ReportWindowQuery, SlaMetrics } from "@/types/reporting";

export const EMPTY_VALUE = "—";

export const SLA_COMPLIANCE_HELP =
  "SLA compliance = met ÷ (met + breached). Conversations still waiting within their SLA aren't counted until they're answered or breached.";

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const SECONDS_PER_DAY = 86400;
const MS_PER_DAY = SECONDS_PER_DAY * 1000;

/** "45s", "42m", "1h 5m", "2d 3h"; null → "—". */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return EMPTY_VALUE;
  const total = Math.max(0, Math.round(seconds));
  if (total < SECONDS_PER_MINUTE) return `${total}s`;
  if (total < SECONDS_PER_HOUR) return `${Math.round(total / SECONDS_PER_MINUTE)}m`;
  if (total < SECONDS_PER_DAY) {
    const hours = Math.floor(total / SECONDS_PER_HOUR);
    const minutes = Math.round((total % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
    if (minutes === 60) return `${hours + 1}h`;
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  const days = Math.floor(total / SECONDS_PER_DAY);
  const hours = Math.round((total % SECONDS_PER_DAY) / SECONDS_PER_HOUR);
  if (hours === 24) return `${days + 1}d`;
  return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
}

/** Up to 2 decimals: "94.2%", "97.25%"; null → "—". */
export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return EMPTY_VALUE;
  return `${value.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })}%`;
}

export function formatCount(value: number): string {
  return value.toLocaleString();
}

// ── Previous-period change ──────────────────────────────────────────────────

/** Whether a higher value is good for the metric (drives green/red). */
const HIGHER_IS_BETTER: Record<ComparedMetricKey, boolean> = {
  slaCompliancePercent: true,
  conversationsReceived: true,
  conversationsResponded: true,
  averageFirstResponseSeconds: false,
  breachedConversations: false,
  averageBreachDurationSeconds: false,
};

function signed(text: string, change: number): string {
  return `${change > 0 ? "+" : "−"}${text}`;
}

function changeText(key: ComparedMetricKey, change: number, previous: number | null): string {
  const magnitude = Math.abs(change);
  switch (key) {
    case "slaCompliancePercent":
      return signed(`${magnitude.toLocaleString(undefined, { maximumFractionDigits: 2 })} pts`, change);
    case "averageFirstResponseSeconds":
    case "averageBreachDurationSeconds":
      return signed(formatDuration(magnitude), change);
    case "conversationsReceived":
    case "conversationsResponded":
      // Volume reads best as a relative change; fall back to the count when there was nothing before.
      if (previous && previous > 0) return signed(`${((magnitude / previous) * 100).toLocaleString(undefined, { maximumFractionDigits: 1 })}%`, change);
      return signed(formatCount(magnitude), change);
    case "breachedConversations":
      return signed(formatCount(magnitude), change);
  }
}

/** KpiCard delta for one metric, or null when there is nothing to compare ("No comparison"). */
export function metricDelta(key: ComparedMetricKey, comparison: PeriodComparison | null | undefined): KpiDelta | null {
  const change = comparison?.change[key];
  if (change === null || change === undefined) return null;
  if (change === 0) return { text: "No change", direction: "flat", tone: "neutral" };
  const improved = HIGHER_IS_BETTER[key] ? change > 0 : change < 0;
  return {
    text: changeText(key, change, comparison!.metrics[key]),
    direction: change > 0 ? "up" : "down",
    tone: improved ? "good" : "bad",
  };
}

// ── Periods ─────────────────────────────────────────────────────────────────

export const REPORT_PRESETS: ReportPeriodPreset[] = ["7d", "30d", "90d"];

export type ReportPeriod =
  | { kind: "preset"; preset: ReportPeriodPreset }
  | { kind: "custom"; startDate: string; endDate: string };

export const DEFAULT_REPORT_PRESET: ReportPeriodPreset = "30d";
export const DEFAULT_REPORT_PERIOD: ReportPeriod = { kind: "preset", preset: DEFAULT_REPORT_PRESET };

/** Calendar dates (yyyy-mm-dd, local) → the API's window; endDate is exclusive, so it's the day after. */
export function toWindowQuery(period: ReportPeriod): ReportWindowQuery {
  if (period.kind === "preset") return { period: period.preset };
  const start = parseCalendarDate(period.startDate);
  const end = parseCalendarDate(period.endDate);
  end.setDate(end.getDate() + 1);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
}

export function periodKey(period: ReportPeriod): string {
  return period.kind === "preset" ? period.preset : `${period.startDate}..${period.endDate}`;
}

/** Local-time Date for a yyyy-mm-dd string. */
export function parseCalendarDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function toCalendarDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const SHORT_DATE: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
const LONG_DATE: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" };

/** "Nov 3 – Dec 2, 2026" for an API window [start, end). */
export function formatWindow(window: { start: string; end: string }): string {
  const start = new Date(window.start);
  // end is exclusive; show the last day it covers.
  const lastDay = new Date(new Date(window.end).getTime() - 1);
  return formatDateSpan(start, lastDay);
}

function formatDateSpan(first: Date, last: Date, timeZone?: string): string {
  const sameYear = first.getFullYear() === last.getFullYear();
  const firstText = first.toLocaleDateString(undefined, { ...(sameYear ? SHORT_DATE : LONG_DATE), timeZone });
  const lastText = last.toLocaleDateString(undefined, { ...LONG_DATE, timeZone });
  return `${firstText} – ${lastText}`;
}

/** "Nov 2 – Nov 8, 2026" from calendar dates (yyyy-mm-dd) that are already in the report's time zone. */
export function formatCalendarSpan(firstDay: string, lastDay: string): string {
  // Read the dates as UTC midnight and format them in UTC, so the viewer's own zone never shifts the day.
  return formatDateSpan(new Date(`${firstDay}T00:00:00Z`), new Date(`${lastDay}T00:00:00Z`), "UTC");
}

/** Weekly list row period: the snapshot's week, shown in the report's time zone. */
export function formatReportPeriod(periodStart: string, periodEnd: string, timeZone: string): string {
  const lastDay = new Date(new Date(periodEnd).getTime() - 1);
  try {
    return formatDateSpan(new Date(periodStart), lastDay, timeZone);
  } catch {
    return formatDateSpan(new Date(periodStart), lastDay);
  }
}

/** "Nov 9, 8:00 AM" */
export function formatDateTime(iso: string, options: { withYear?: boolean } = {}): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    ...(options.withYear ? { year: "numeric" } : {}),
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, LONG_DATE);
}

/** Whole days between two ISO instants. */
export function daysBetween(startIso: string, endIso: string): number {
  return Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / MS_PER_DAY);
}

// ── Footnotes ───────────────────────────────────────────────────────────────

export function hasReconstructed(metrics: SlaMetrics): boolean {
  return metrics.reconstructedCycles > 0;
}
