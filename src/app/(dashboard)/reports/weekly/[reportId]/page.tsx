"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Clock, Minus, RefreshCw, TrendingDown, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { describeBillingError } from "@/components/BillingNotice";
import { complianceColor } from "@/components/coverage-metrics";
import { Button } from "@/components/ui/button";
import { MetricKpis } from "@/components/reports/MetricKpis";
import { MetricNotes } from "@/components/reports/MetricNotes";
import { ReportError, ReportLoading } from "@/components/reports/ReportStates";
import { useCanManageReports } from "@/components/reports/ReportsTabs";
import { useWeeklyReport } from "@/hooks/useReporting";
import { retryWeeklyReportDeliveries } from "@/services/api";
import { formatCalendarSpan, formatCount, formatDuration, formatPercent } from "@/lib/reporting";
import { cn } from "@/lib/utils";
import type { DeliverySummary, MailboxPerformance, MailboxTrend, WeeklyReport } from "@/types/reporting";

/**
 * A stored weekly snapshot. Everything shown comes from report.metrics, never from live metrics,
 * so the report reads the same whenever it's opened. Report emails link here.
 */
export default function WeeklyReportPage() {
  const { reportId } = useParams<{ reportId: string }>();
  const report = useWeeklyReport(reportId);

  return (
    <div className="space-y-6">
      <Link href="/reports/weekly" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        All weekly reports
      </Link>
      {report.error ? (
        <ReportError error={report.error} notFound="Report not found or you don't have access" onRetry={report.refetch} />
      ) : !report.data ? (
        <ReportLoading />
      ) : (
        <ReportBody report={report.data} onRetried={report.refetch} />
      )}
    </div>
  );
}

function ReportBody({ report, onRetried }: { report: WeeklyReport; onRetried: () => void }) {
  const snapshot = report.metrics;
  const generated = new Date(report.generatedAt);

  return (
    <>
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[21px] font-semibold tracking-[-0.02em]">{snapshot.workspace.name} · Weekly report</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatCalendarSpan(snapshot.period.firstDay, snapshot.period.lastDay)} ({snapshot.period.timezone})
          </p>
        </div>
        <p className="flex shrink-0 items-center gap-1.5 text-[13px] text-muted-foreground">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Snapshot generated {generated.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} at{" "}
          {generated.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
        </p>
      </header>

      <MetricKpis metrics={snapshot.metrics} comparison={snapshot.previousPeriod} comparisonLabel="vs prev week" />
      <MetricNotes metrics={snapshot.metrics} />

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0"><SnapshotMailboxTable rows={snapshot.mailboxes} /></div>
        <DeliveryCard reportId={report.id} summary={report.deliverySummary} onRetried={onRetried} />
      </div>
    </>
  );
}

const TREND: Record<MailboxTrend, { label: string; icon: typeof TrendingUp; className: string }> = {
  improving: { label: "Improving", icon: TrendingUp, className: "text-success" },
  declining: { label: "Declining", icon: TrendingDown, className: "text-destructive" },
  steady: { label: "Steady", icon: Minus, className: "text-muted-foreground" },
  insufficient_data: { label: "Not enough data", icon: Minus, className: "text-subtle-foreground" },
};

/** Week-over-week SLA compliance direction, as classified when the report was generated. */
function TrendLabel({ trend }: { trend: MailboxTrend }) {
  const { label, icon: Icon, className } = TREND[trend];
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium", className)}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />{label}
    </span>
  );
}

const HEAD = "px-4 py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground";
const CELL = "px-4 py-3 font-mono text-[13px] tabular-nums";

function SnapshotMailboxTable({ rows }: { rows: MailboxPerformance[] }) {
  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <header className="border-b px-4 py-3.5">
        <h2 className="text-[13px] font-semibold tracking-[-0.01em]">By mailbox</h2>
        <p className="text-xs text-muted-foreground">As recorded when the report was generated</p>
      </header>
      {rows.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">No mailboxes were connected that week.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b">
                <th scope="col" className={HEAD}>Mailbox</th>
                <th scope="col" className={HEAD}>SLA</th>
                <th scope="col" className={HEAD}>Received</th>
                <th scope="col" className={HEAD}>Responded</th>
                <th scope="col" className={HEAD}>Avg 1st resp.</th>
                <th scope="col" className={HEAD}>Breached</th>
                <th scope="col" className={HEAD}>vs prev week</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ mailbox, metrics, trend }) => (
                <tr key={mailbox.id} className="border-b last:border-b-0">
                  <td className="px-4 py-3">
                    <p className="font-mono text-[13px] font-medium">{mailbox.emailAddress}</p>
                    <p className="text-xs text-muted-foreground">{mailbox.ownerName} · {mailbox.teamName}</p>
                  </td>
                  <td className={cn(CELL, "font-semibold", metrics.slaCompliancePercent === null ? "text-muted-foreground" : complianceColor(metrics.slaCompliancePercent))}>
                    {formatPercent(metrics.slaCompliancePercent)}
                  </td>
                  <td className={CELL}>{formatCount(metrics.conversationsReceived)}</td>
                  <td className={CELL}>{formatCount(metrics.conversationsResponded)}</td>
                  <td className={CELL}>{formatDuration(metrics.averageFirstResponseSeconds)}</td>
                  <td className={CELL}>{formatCount(metrics.breachedConversations)}</td>
                  <td className="px-4 py-3"><TrendLabel trend={trend} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function DeliveryCard({ reportId, summary, onRetried }: { reportId: string; summary: DeliverySummary; onRetried: () => void }) {
  const canManage = useCanManageReports();
  const [retrying, setRetrying] = useState(false);
  const total = summary.sent + summary.pending + summary.failed;
  const rows = [
    { label: "Sent", value: summary.sent, dot: "bg-success" },
    { label: "Pending", value: summary.pending, dot: "bg-warning" },
    { label: "Failed", value: summary.failed, dot: "bg-destructive" },
  ];

  async function retry() {
    setRetrying(true);
    try {
      const { requeued } = await retryWeeklyReportDeliveries(reportId);
      toast.success(
        requeued === 1 ? "1 delivery requeued" : `${requeued} deliveries requeued`,
        { description: "Retried emails go out within about 10 minutes." },
      );
      onRetried();
    } catch (caught) {
      toast.error("Couldn't retry deliveries", {
        description: describeBillingError(caught, "current") ?? (caught instanceof Error ? caught.message : undefined),
      });
    } finally {
      setRetrying(false);
    }
  }

  return (
    <section className="h-fit overflow-hidden rounded-lg border bg-card">
      <header className="border-b px-4 py-3.5">
        <h2 className="text-[13px] font-semibold tracking-[-0.01em]">Delivery</h2>
      </header>
      <div className="space-y-4 px-4 py-4">
        {total === 0 ? (
          <p className="text-sm text-muted-foreground">This report had no recipients.</p>
        ) : (
          <>
            <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
              {rows.filter((row) => row.value > 0).map((row) => (
                <span key={row.label} className={row.dot} style={{ flexGrow: row.value }} />
              ))}
            </div>
            <dl className="space-y-2.5 text-sm">
              {rows.map((row) => (
                <div key={row.label} className="flex items-center gap-2">
                  <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", row.dot)} />
                  <dt className="flex-1">{row.label}</dt>
                  <dd className="font-mono font-semibold tabular-nums">{row.value}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
        {canManage && summary.failed > 0 && (
          <div className="space-y-3 border-t pt-4">
            <p className="text-xs text-muted-foreground">Retried emails go out within about 10 minutes.</p>
            <Button variant="outline" className="w-full" onClick={retry} disabled={retrying}>
              <RefreshCw className={cn("h-4 w-4", retrying && "animate-spin")} aria-hidden="true" />
              {retrying ? "Retrying…" : "Retry failed deliveries"}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
