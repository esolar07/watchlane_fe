"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, FileBarChart, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReportEmpty, ReportError, ReportLoading } from "@/components/reports/ReportStates";
import { ReportsPageHeader, ReportsTabs, useCanManageReports } from "@/components/reports/ReportsTabs";
import { FilterMenu, StatusBadge } from "@/components/reports/WeeklyReportParts";
import { useWeeklyReports } from "@/hooks/useReporting";
import { formatDateTime, formatReportPeriod } from "@/lib/reporting";
import type { WeeklyReportFilters, WeeklyReportStatus, WeeklyReportSummary } from "@/types/reporting";

type StatusChoice = "all" | WeeklyReportStatus;
type RangeChoice = "4" | "8" | "12" | "26" | "all";

const STATUS_OPTIONS: { value: StatusChoice; label: string }[] = [
  { value: "all", label: "All" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "DELIVERY_FAILED", label: "Delivery failed" },
  { value: "GENERATED", label: "Generated" },
];
const RANGE_OPTIONS: { value: RangeChoice; label: string }[] = [
  { value: "4", label: "Last 4 weeks" },
  { value: "8", label: "Last 8 weeks" },
  { value: "12", label: "Last 12 weeks" },
  { value: "26", label: "Last 26 weeks" },
  { value: "all", label: "All available" },
];
const LIST_LIMIT = 100;

function weeksAgoIso(weeks: number): string {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - weeks * 7);
  return date.toISOString();
}

export default function WeeklyReportsPage() {
  const canManage = useCanManageReports();
  return (
    <div className="space-y-6">
      <ReportsPageHeader description="Weekly workspace snapshots sent to your recipients" />
      <ReportsTabs />
      {canManage ? (
        <WeeklyReportList />
      ) : (
        <ReportEmpty icon={Lock} title="Weekly reports are for owners and admins" description="Mailbox reports for your teams are on the Mailboxes tab." />
      )}
    </div>
  );
}

function WeeklyReportList() {
  const [status, setStatus] = useState<StatusChoice>("all");
  const [range, setRange] = useState<RangeChoice>("8");
  const filters = useMemo<WeeklyReportFilters>(() => ({
    status: status === "all" ? undefined : status,
    startDate: range === "all" ? undefined : weeksAgoIso(Number(range)),
    limit: LIST_LIMIT,
  }), [status, range]);
  const reports = useWeeklyReports(filters);
  const filtered = status !== "all" || range !== "8";

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <FilterMenu label="Status" value={status} options={STATUS_OPTIONS} onChange={setStatus} />
        <FilterMenu label="Period" value={range} options={RANGE_OPTIONS} onChange={setRange} icon="calendar" />
      </div>

      {reports.error ? (
        <ReportError error={reports.error} notFound="Reports aren't available" onRetry={reports.refetch} />
      ) : !reports.data ? (
        <ReportLoading />
      ) : reports.data.length === 0 ? (
        <ReportEmpty
          icon={FileBarChart}
          title={filtered ? "No reports match these filters" : "No weekly reports yet"}
          description={filtered
            ? "Try a wider period or clear the filters."
            : "Turn on the weekly report in Settings. The first one is generated after its week ends."}
          action={!filtered ? <Button asChild size="sm" variant="outline"><Link href="/reports/settings">Report settings</Link></Button> : undefined}
        />
      ) : (
        <WeeklyReportTable reports={reports.data} />
      )}
    </>
  );
}

const HEAD = "px-4 py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground";

function WeeklyReportTable({ reports }: { reports: WeeklyReportSummary[] }) {
  const router = useRouter();
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b">
            <th scope="col" className={HEAD}>Period</th>
            <th scope="col" className={HEAD}>Status</th>
            <th scope="col" className={HEAD}>Generated</th>
            <th scope="col"><span className="sr-only">Open report</span></th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => {
            const href = `/reports/weekly/${report.id}`;
            return (
              <tr
                key={report.id}
                onClick={(event) => { if (!(event.target as HTMLElement).closest("a")) router.push(href); }}
                className="cursor-pointer border-b transition-colors last:border-b-0 hover:bg-muted/50"
              >
                <td className="px-4 py-3 font-medium">
                  <Link href={href} className="hover:underline focus-visible:underline">
                    {formatReportPeriod(report.periodStart, report.periodEnd, report.timezone)}
                  </Link>
                </td>
                <td className="px-4 py-3"><StatusBadge status={report.status} /></td>
                <td className="px-4 py-3 font-mono text-[13px] text-muted-foreground">{formatDateTime(report.generatedAt)}</td>
                <td className="pr-4 text-muted-foreground"><ChevronRight className="h-4 w-4" aria-hidden="true" /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
