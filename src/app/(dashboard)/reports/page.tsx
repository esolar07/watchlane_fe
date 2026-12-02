"use client";

import { Suspense, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Inbox } from "lucide-react";
import { DateRangeMenu } from "@/components/dashboard/DateRangeMenu";
import { MailboxReportTable } from "@/components/reports/MailboxReportTable";
import { MetricKpis } from "@/components/reports/MetricKpis";
import { MetricNotes } from "@/components/reports/MetricNotes";
import { PeriodControls, Segmented } from "@/components/reports/PeriodControls";
import { ReportEmpty, ReportError, ReportLoading } from "@/components/reports/ReportStates";
import { ReportsPageHeader, ReportsTabs, useCanManageReports } from "@/components/reports/ReportsTabs";
import { RetentionNotice } from "@/components/reports/RetentionNotice";
import { useMailboxReports } from "@/hooks/useReporting";
import { reportPeriodQuery, useReportPeriod } from "@/hooks/useReportPeriod";
import { useWorkspace } from "@/hooks/useWorkspace";
import { formatWindow, REPORT_PRESETS } from "@/lib/reporting";
import type { MailboxType } from "@/types/reporting";

type MailboxTypeChoice = "all" | MailboxType;

const TYPE_OPTIONS: { value: MailboxTypeChoice; label: string }[] = [
  { value: "all", label: "All" },
  { value: "shared", label: "Shared" },
  { value: "personal", label: "Personal" },
];

export default function ReportsPage() {
  return (
    <Suspense fallback={<ReportLoading />}>
      <MailboxReports />
    </Suspense>
  );
}

function useMailboxTypeParam(): [MailboxTypeChoice, (next: MailboxTypeChoice) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = params.get("type");
  const value: MailboxTypeChoice = raw === "shared" || raw === "personal" ? raw : "all";
  const setValue = (next: MailboxTypeChoice) => {
    const updated = new URLSearchParams(params.toString());
    if (next === "all") updated.delete("type");
    else updated.set("type", next);
    const query = updated.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };
  return [value, setValue];
}

function MailboxReports() {
  const { activeWorkspace } = useWorkspace();
  const canManage = useCanManageReports();
  const [period, setPeriod] = useReportPeriod();
  const [mailboxType, setMailboxType] = useMailboxTypeParam();
  const [editingCustom, setEditingCustom] = useState(false);
  const report = useMailboxReports(period, mailboxType === "all" ? undefined : mailboxType);
  const data = report.data;

  return (
    <div className="space-y-6">
      <ReportsPageHeader
        description={canManage
          ? <>SLA performance by mailbox{activeWorkspace && <> · <span className="font-medium text-foreground">{activeWorkspace.name}</span></>}</>
          : <MemberTeamsLine teamNames={data?.mailboxes.map((row) => row.mailbox.teamName)} />}
        action={
          <DateRangeMenu
            value={period.kind === "preset" && !editingCustom ? period.preset : null}
            presets={REPORT_PRESETS}
            lockBeyondHistory={false}
            onChange={(preset) => { setEditingCustom(false); setPeriod({ kind: "preset", preset }); }}
            onCustom={() => setEditingCustom(true)}
          />
        }
      />
      <ReportsTabs />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <PeriodControls
          period={period}
          onChange={setPeriod}
          windowLabel={data ? formatWindow(data.period) : undefined}
          editingCustom={editingCustom}
          onEditingCustomChange={setEditingCustom}
        />
        <div className="flex items-center gap-2.5">
          <span className="text-[13px] text-muted-foreground">Mailbox type</span>
          <Segmented label="Mailbox type" options={TYPE_OPTIONS} value={mailboxType} onChange={setMailboxType} />
        </div>
      </div>

      {report.error ? (
        <ReportError error={report.error} notFound="Reports aren't available" onRetry={report.refetch} />
      ) : !data ? (
        <ReportLoading />
      ) : (
        <div className={report.isLoading ? "space-y-6 opacity-60 transition-opacity" : "space-y-6"} aria-busy={report.isLoading}>
          <RetentionNotice retention={data.retention} />
          <MetricKpis metrics={data.totals} />
          <MetricNotes metrics={data.totals} />
          {data.mailboxes.length === 0 ? (
            <ReportEmpty
              icon={Inbox}
              title={mailboxType === "all" ? "No mailboxes yet" : `No ${mailboxType} mailboxes`}
              description={mailboxType === "all"
                ? (canManage ? "Connect a mailbox to start measuring SLA performance." : "Mailboxes connected to your teams will show up here.")
                : "Try another mailbox type."}
            />
          ) : (
            <MailboxReportTable
              rows={data.mailboxes}
              detailHref={(mailboxId) => `/reports/mailboxes/${mailboxId}${reportPeriodQuery(period)}`}
            />
          )}
        </div>
      )}
    </div>
  );
}

/** Members only see their own teams' mailboxes; say which teams. */
function MemberTeamsLine({ teamNames }: { teamNames: string[] | undefined }) {
  const unique = Array.from(new Set(teamNames ?? []));
  return (
    <>
      Mailboxes for your teams
      {unique.length > 0 && <> · <span className="font-medium text-foreground">{unique.join(", ")}</span></>}
    </>
  );
}
