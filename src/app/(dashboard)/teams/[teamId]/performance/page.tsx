"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  AlertOctagon,
  BarChart3,
  Building2,
  CheckCircle2,
  HelpCircle,
  Hourglass,
  Inbox,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { usePerformanceDashboard } from "@/hooks/usePerformanceDashboard";
import { LateResponseTable } from "@/components/late-response-table";
import { DatePresetFilter } from "@/components/date-preset-filter";
import { getDateRange, type DatePreset } from "@/lib/date-presets";
import { TeamTabNav } from "@/components/team-tab-nav";
import { HelpTooltip } from "@/components/ui/help-tooltip";
import {
  complianceColor,
  complianceBg,
} from "@/components/coverage-metrics";
import type { PerformanceDashboard } from "@/types/dashboard";

export default function TeamPerformancePage() {
  const params = useParams<{ teamId: string }>();
  const router = useRouter();
  const teamId = params?.teamId ?? "";

  const [datePreset, setDatePreset] = useState<DatePreset>("7d");
  const { startDate, endDate } = useMemo(
    () => getDateRange(datePreset),
    [datePreset],
  );

  const { data, isLoading, error } = usePerformanceDashboard({
    teamId,
    startDate,
    endDate,
  });

  return (
    <div className="space-y-6">
      <PageHeader onBack={() => router.push("/dashboard")} />
      <TeamTabNav
        teamId={teamId}
        rightSlot={
          <DatePresetFilter value={datePreset} onChange={setDatePreset} className="h-7" />
        }
      />
      <PerformanceContent data={data} isLoading={isLoading} error={error} />
    </div>
  );
}

function PageHeader({ onBack }: { onBack: () => void }) {
  return (
    <div className="flex items-center gap-4">
      <Button variant="ghost" size="icon" onClick={onBack} aria-label="Back">
        <ArrowLeft className="h-4 w-4" />
      </Button>
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
          <Building2 className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-[21px] font-semibold tracking-[-0.02em]">Performance</h1>
          <p className="text-sm text-muted-foreground">
            Historical SLA compliance.
          </p>
        </div>
      </div>
    </div>
  );
}

interface PerformanceContentProps {
  data: PerformanceDashboard | null;
  isLoading: boolean;
  error: string | null;
}

function PerformanceContent({
  data,
  isLoading,
  error,
}: PerformanceContentProps) {
  if (isLoading && !data) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  if (!data) return null;
  if (data.totalInbound === 0) return <EmptyState />;
  return (
    <>
      <PerformanceKpis data={data} />
      <LateResponseTable threads={data.lateResponseThreads} />
      <TrendChartPlaceholder />
    </>
  );
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center py-24">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <Card className="border-destructive/30 bg-destructive/5">
      <CardContent className="flex items-center gap-3 py-6">
        <AlertOctagon className="h-5 w-5 shrink-0 text-destructive" />
        <p className="text-sm text-destructive">{message}</p>
      </CardContent>
    </Card>
  );
}

function EmptyState() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center gap-3 py-16">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Inbox className="h-6 w-6 text-muted-foreground" />
        </div>
        <h3 className="text-sm font-medium">
          No inbound threads in this period
        </h3>
        <p className="text-sm text-muted-foreground">
          Try selecting a different date range.
        </p>
      </CardContent>
    </Card>
  );
}

function latePercent(late: number, totalInbound: number): number {
  if (totalInbound === 0) return 0;
  return Math.round((late / totalInbound) * 100);
}

function PerformanceKpis({ data }: { data: PerformanceDashboard }) {
  return (
    <section
      aria-label="Performance KPIs"
      className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"
    >
      <ComplianceTile
        compliancePercent={data.compliancePercent}
        totalInbound={data.totalInbound}
      />
      <PerformanceTile
        label="Inbound Threads"
        helpText="Threads that received their first inbound message in this window."
        helpLink="/help#coverage"
        value={data.totalInbound}
        icon={Inbox}
      />
      <PerformanceTile
        label="Late Replies"
        helpText="Threads where the first reply was sent past the SLA window."
        helpLink="/help#breach"
        value={data.lateResponses}
        icon={Hourglass}
        valueClassName={data.lateResponses > 0 ? "text-warning" : undefined}
        microcopy={
          data.totalInbound > 0
            ? `(${latePercent(data.lateResponses, data.totalInbound)}%)`
            : undefined
        }
      />
      <PerformanceTile
        label="Missed"
        helpText="Threads that still have no first reply."
        helpLink="/help#coverage"
        value={data.unreplied}
        icon={HelpCircle}
        valueClassName={data.unreplied > 0 ? "text-destructive" : undefined}
      />
    </section>
  );
}

function ComplianceTile({
  compliancePercent,
  totalInbound,
}: {
  compliancePercent: number;
  totalInbound: number;
}) {
  return (
    <Card
      className={cn(
        "border transition-shadow hover:shadow-md",
        complianceBg(compliancePercent),
      )}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          <HelpTooltip
            label="SLA Compliance"
            description="Replies within SLA divided by replies (covered + late)."
            helpLink="/help#coverage"
          />
        </CardTitle>
        <CheckCircle2
          className={cn("h-4 w-4", complianceColor(compliancePercent))}
        />
      </CardHeader>
      <CardContent className="pt-0">
        <p
          className={cn(
            "text-2xl font-bold",
            complianceColor(compliancePercent),
          )}
        >
          {compliancePercent.toFixed(1)}%
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          of {totalInbound} {totalInbound === 1 ? "thread" : "threads"}
        </p>
      </CardContent>
    </Card>
  );
}

interface PerformanceTileProps {
  label: string;
  helpText: string;
  helpLink: string;
  value: string | number;
  icon: typeof Inbox;
  valueClassName?: string;
  microcopy?: string;
}

function PerformanceTile({
  label,
  helpText,
  helpLink,
  value,
  icon: Icon,
  valueClassName,
  microcopy,
}: PerformanceTileProps) {
  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          <HelpTooltip
            label={label}
            description={helpText}
            helpLink={helpLink}
          />
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent className="pt-0">
        <p className={cn("text-2xl font-bold", valueClassName)}>{value}</p>
        {microcopy && (
          <p className="mt-1 text-xs text-muted-foreground">{microcopy}</p>
        )}
      </CardContent>
    </Card>
  );
}

function TrendChartPlaceholder() {
  return (
    <Card className="border-border/60 bg-muted/30 shadow-none">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <BarChart3 className="h-4 w-4" />
          Compliance Trend
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="text-xs text-muted-foreground">
          Trend data will appear once available.
        </p>
      </CardContent>
    </Card>
  );
}
