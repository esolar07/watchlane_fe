"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { complianceColor } from "@/components/coverage-metrics";
import { formatCount, formatDuration, formatPercent } from "@/lib/reporting";
import { cn } from "@/lib/utils";
import type { MailboxReportRow, MailboxType } from "@/types/reporting";

const HEAD = "px-3 py-2.5 text-left align-bottom text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground";
const CELL = "px-3 py-3.5 font-mono text-[13px] tabular-nums";
const LIVE_TINT = "bg-primary/[0.06]";

export function MailboxTypeBadge({ type }: { type: MailboxType }) {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full border px-2 py-px text-[11px] font-medium text-muted-foreground">
      {type === "shared" ? "Shared" : "Personal"}
    </span>
  );
}

/** One row per mailbox: the selected period's metrics, then live counts. Rows open the mailbox. */
export function MailboxReportTable({ rows, detailHref }: {
  rows: MailboxReportRow[];
  detailHref: (mailboxId: string) => string;
}) {
  const router = useRouter();
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full min-w-[960px] border-collapse text-sm">
        <thead>
          <tr className="border-b">
            <th scope="col" className="border-r-0" />
            <th scope="colgroup" colSpan={6} className="border-b px-3 py-2 text-center text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
              Historical · selected period
            </th>
            <th scope="colgroup" colSpan={3} className={cn("border-b border-l px-3 py-2 text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground", LIVE_TINT)}>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />
                Live now
              </span>
            </th>
            <th aria-hidden="true" />
          </tr>
          <tr className="border-b">
            <th scope="col" className={cn(HEAD, "pl-4")}>Mailbox</th>
            <th scope="col" className={HEAD}>SLA</th>
            <th scope="col" className={HEAD}>Received</th>
            <th scope="col" className={HEAD}>Responded</th>
            <th scope="col" className={HEAD}>Avg 1st resp.</th>
            <th scope="col" className={HEAD}>Breached</th>
            <th scope="col" className={HEAD}>Avg breach</th>
            <th scope="col" className={cn(HEAD, "border-l text-foreground", LIVE_TINT)}>Open</th>
            <th scope="col" className={cn(HEAD, "text-foreground", LIVE_TINT)}>At risk</th>
            <th scope="col" className={cn(HEAD, "text-foreground", LIVE_TINT)}>Overdue</th>
            <th scope="col"><span className="sr-only">Open details</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ mailbox, metrics, live }) => {
            const href = detailHref(mailbox.id);
            const compliance = metrics.slaCompliancePercent;
            return (
              <tr
                key={mailbox.id}
                onClick={(event) => {
                  // Let real links / modified clicks behave normally.
                  if (event.defaultPrevented || (event.target as HTMLElement).closest("a")) return;
                  router.push(href);
                }}
                className="cursor-pointer border-b transition-colors last:border-b-0 hover:bg-muted/50"
              >
                <td className="py-3 pr-3 pl-4">
                  <Link href={href} className="font-mono text-[13px] font-medium hover:underline focus-visible:underline">
                    {mailbox.emailAddress}
                  </Link>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
                    <span>{mailbox.ownerName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{mailbox.teamName}</span>
                    <MailboxTypeBadge type={mailbox.mailboxType} />
                  </div>
                </td>
                <td className={cn(CELL, "font-semibold", compliance === null ? "text-muted-foreground" : complianceColor(compliance))}>
                  {formatPercent(compliance)}
                </td>
                <td className={CELL}>{formatCount(metrics.conversationsReceived)}</td>
                <td className={CELL}>{formatCount(metrics.conversationsResponded)}</td>
                <td className={CELL}>{formatDuration(metrics.averageFirstResponseSeconds)}</td>
                <td className={CELL}>{formatCount(metrics.breachedConversations)}</td>
                <td className={CELL}>{formatDuration(metrics.averageBreachDurationSeconds)}</td>
                <LiveCell value={live.openConversations} className="border-l" />
                <LiveCell value={live.atRiskConversations} tone="text-warning" />
                <LiveCell value={live.overdueConversations} tone="text-destructive" />
                <td className="pr-3 text-muted-foreground">
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function LiveCell({ value, tone, className }: { value: number; tone?: string; className?: string }) {
  return (
    <td className={cn(CELL, LIVE_TINT, className, value === 0 ? "text-subtle-foreground" : tone && cn("font-semibold", tone))}>
      {formatCount(value)}
    </td>
  );
}
