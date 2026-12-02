"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useParams, useSearchParams } from "next/navigation";
import { BarChart3, ChevronLeft, Folder, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LiveStatusStrip } from "@/components/reports/LiveStatusStrip";
import { MailboxTypeBadge } from "@/components/reports/MailboxReportTable";
import { MetricKpis } from "@/components/reports/MetricKpis";
import { MetricNotes } from "@/components/reports/MetricNotes";
import { PeriodControls } from "@/components/reports/PeriodControls";
import { ReportEmpty, ReportError, ReportLoading, UpgradePrompt } from "@/components/reports/ReportStates";
import { RetentionNotice } from "@/components/reports/RetentionNotice";
import { TrendChart, TrendTable, trendGranularity } from "@/components/reports/TrendChart";
import { useMailboxReport } from "@/hooks/useReporting";
import { reportPeriodQuery, useReportPeriod } from "@/hooks/useReportPeriod";
import { complianceColor } from "@/components/coverage-metrics";
import { formatCount, formatDuration, formatPercent, formatWindow, type ReportPeriod } from "@/lib/reporting";
import { cn } from "@/lib/utils";
import type { MailboxReportDetail, ReportFolder, SlaMetrics, TrendPoint } from "@/types/reporting";

export default function MailboxReportPage() {
  return (
    <Suspense fallback={<ReportLoading />}>
      <MailboxReport />
    </Suspense>
  );
}

function MailboxReport() {
  const { mailboxId } = useParams<{ mailboxId: string }>();
  const [period, setPeriod] = useReportPeriod();
  const [editingCustom, setEditingCustom] = useState(false);
  const [folderId, setFolderId] = useFolderParam();
  const report = useMailboxReport(mailboxId, period, folderId);
  const data = report.data;

  return (
    <div className="space-y-6">
      <BackLink period={period} />
      {report.error ? (
        <ReportError error={report.error} notFound="Mailbox not found or you don't have access" onRetry={report.refetch} />
      ) : !data ? (
        <ReportLoading />
      ) : (
        <>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <MailboxHeader data={data} />
            <PeriodControls
              period={period}
              onChange={setPeriod}
              windowLabel={formatWindow(data.period)}
              editingCustom={editingCustom}
              onEditingCustomChange={setEditingCustom}
            />
          </div>
          <div className={report.isLoading ? "space-y-6 opacity-60 transition-opacity" : "space-y-6"} aria-busy={report.isLoading}>
            <RetentionNotice retention={data.retention} />
            {data.folder && <FolderFilterChip folder={data.folder} onClear={() => setFolderId(undefined)} />}
            <LiveStatusStrip live={data.live} />
            <MetricKpis
              metrics={data.metrics}
              layout="grid"
              comparison={data.reportingLevel === "full" ? data.comparison : undefined}
            />
            <MetricNotes metrics={data.metrics} />
            {data.reportingLevel === "basic" ? (
              <UpgradePrompt
                title="Trends and period comparison are on Pro"
                description="See how SLA compliance and response times move day by day, and how this period compares with the last one."
              />
            ) : (
              <TrendCard points={data.trends ?? []} />
            )}
            {data.folders && data.folders.length > 0 && <FolderBreakdown folders={data.folders} onSelect={setFolderId} />}
          </div>
        </>
      )}
    </div>
  );
}

function BackLink({ period }: { period: ReportPeriod }) {
  return (
    <Link href={`/reports${reportPeriodQuery(period)}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      All mailboxes
    </Link>
  );
}

function MailboxHeader({ data }: { data: MailboxReportDetail }) {
  const { mailbox } = data;
  return (
    <div className="min-w-0">
      <h1 className="truncate font-mono text-[21px] font-semibold tracking-[-0.02em]">{mailbox.emailAddress}</h1>
      <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <MailboxTypeBadge type={mailbox.mailboxType} />
        <span>Owner <span className="text-foreground">{mailbox.ownerName}</span> · Team <span className="text-foreground">{mailbox.teamName}</span></span>
      </p>
    </div>
  );
}

function TrendCard({ points }: { points: TrendPoint[] }) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const granularity = trendGranularity(points);
  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3.5">
        <div>
          <h2 className="text-[13px] font-semibold tracking-[-0.01em]">SLA compliance trend</h2>
          <p className="text-xs text-muted-foreground">
            {granularity === "week" ? "Weekly" : "Daily"} · breached conversations shown as bars below
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden items-center gap-3 text-xs text-muted-foreground sm:flex" aria-hidden="true">
            <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 rounded bg-primary" />Compliance</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-destructive/75" />Breached</span>
          </div>
          {points.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setView(view === "chart" ? "table" : "chart")}>
              {view === "chart" ? "View as table" : "View as chart"}
            </Button>
          )}
        </div>
      </header>
      {points.length === 0 ? (
        <div className="p-4">
          <ReportEmpty icon={BarChart3} title="No trend data yet" description="Trends appear once this mailbox has conversations in the selected period." />
        </div>
      ) : view === "chart" ? (
        <div className="px-4 pt-4 pb-2"><TrendChart points={points} /></div>
      ) : (
        <TrendTable points={points} />
      )}
    </section>
  );
}

function useFolderParam(): [string | undefined, (next: string | undefined) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const setFolder = (next: string | undefined) => {
    const updated = new URLSearchParams(params.toString());
    if (next) updated.set("folder", next);
    else updated.delete("folder");
    const query = updated.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };
  return [params.get("folder") ?? undefined, setFolder];
}

/** Period metrics are for one folder; live counts are still the whole mailbox's. */
function FolderFilterChip({ folder, onClear }: { folder: ReportFolder; onClear: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="inline-flex items-center gap-1.5 rounded-full border bg-muted/60 py-1 pr-1 pl-3">
        <Folder className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        <span className="font-mono text-[13px]">{folder.path || folder.name}</span>
        <button type="button" onClick={onClear} aria-label="Show the whole mailbox" className="rounded-full p-0.5 hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </span>
      <span className="text-xs text-muted-foreground">Period metrics are for this folder. Live counts cover the whole mailbox.</span>
    </div>
  );
}

const HEAD = "px-4 py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground";
const CELL = "px-4 py-3 font-mono text-[13px] tabular-nums";

/** Per monitored folder. A conversation in two folders counts in both rows. */
function FolderBreakdown({ folders, onSelect }: { folders: { folder: ReportFolder; metrics: SlaMetrics }[]; onSelect: (folderId: string) => void }) {
  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <header className="border-b px-4 py-3.5">
        <h2 className="text-[13px] font-semibold tracking-[-0.01em]">By folder</h2>
        <p className="text-xs text-muted-foreground">Monitored folders. A conversation in two folders counts in both.</p>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b">
              <th scope="col" className={HEAD}>Folder</th>
              <th scope="col" className={HEAD}>SLA</th>
              <th scope="col" className={HEAD}>Received</th>
              <th scope="col" className={HEAD}>Avg 1st resp.</th>
              <th scope="col" className={HEAD}>Breached</th>
            </tr>
          </thead>
          <tbody>
            {folders.map(({ folder, metrics }) => (
              <tr key={folder.id} className="border-b last:border-b-0 hover:bg-muted/50">
                <td className="px-4 py-3">
                  <button type="button" onClick={() => onSelect(folder.id)} className="text-left font-mono text-[13px] font-medium hover:underline focus-visible:underline focus-visible:outline-none">
                    {folder.path || folder.name}
                  </button>
                </td>
                <td className={cn(CELL, "font-semibold", metrics.slaCompliancePercent === null ? "text-muted-foreground" : complianceColor(metrics.slaCompliancePercent))}>
                  {formatPercent(metrics.slaCompliancePercent)}
                </td>
                <td className={CELL}>{formatCount(metrics.conversationsReceived)}</td>
                <td className={CELL}>{formatDuration(metrics.averageFirstResponseSeconds)}</td>
                <td className={CELL}>{formatCount(metrics.breachedConversations)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
