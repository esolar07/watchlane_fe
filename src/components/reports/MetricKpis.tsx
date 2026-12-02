import { KpiCard } from "@/components/dashboard/KpiCard";
import { formatCount, formatDuration, formatPercent, metricDelta, SLA_COMPLIANCE_HELP } from "@/lib/reporting";
import { cn } from "@/lib/utils";
import type { ComparedMetricKey, PeriodComparison, SlaMetrics } from "@/types/reporting";

interface MetricKpisProps {
  metrics: SlaMetrics;
  /**
   * Omit to hide the change line entirely (e.g. the period list, or Starter plans).
   * Pass null to show "No comparison" (the previous period is outside retention).
   */
  comparison?: PeriodComparison | null;
  /** e.g. "vs prev period", "vs prev week" */
  comparisonLabel?: string;
  /** "row": six across on wide screens; "grid": three across. */
  layout?: "row" | "grid";
}

interface MetricSpec {
  key: ComparedMetricKey;
  label: string;
  value: (metrics: SlaMetrics) => string;
  help?: string;
  helpLink?: string;
}

const METRICS: MetricSpec[] = [
  {
    key: "slaCompliancePercent",
    label: "SLA compliance",
    value: (m) => formatPercent(m.slaCompliancePercent),
    help: SLA_COMPLIANCE_HELP,
    helpLink: "/help#sla-compliance",
  },
  { key: "conversationsReceived", label: "Received", value: (m) => formatCount(m.conversationsReceived) },
  { key: "conversationsResponded", label: "Responded", value: (m) => formatCount(m.conversationsResponded) },
  { key: "averageFirstResponseSeconds", label: "Avg first response", value: (m) => formatDuration(m.averageFirstResponseSeconds) },
  { key: "breachedConversations", label: "Breached", value: (m) => formatCount(m.breachedConversations) },
  {
    key: "averageBreachDurationSeconds",
    label: "Avg breach",
    value: (m) => formatDuration(m.averageBreachDurationSeconds),
    help: "How long completed breaches stayed past their SLA before the first reply, on average.",
  },
];

export function MetricKpis({ metrics, comparison, comparisonLabel = "vs prev period", layout = "row" }: MetricKpisProps) {
  const showComparison = comparison !== undefined;
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2", layout === "row" ? "lg:grid-cols-3 2xl:grid-cols-6" : "lg:grid-cols-3")}>
      {METRICS.map((spec) => {
        const delta = showComparison ? metricDelta(spec.key, comparison) : null;
        return (
          <KpiCard
            key={spec.key}
            label={spec.label}
            help={spec.help}
            helpLink={spec.helpLink}
            value={spec.value(metrics)}
            delta={delta}
            comparisonLabel={comparisonLabel}
            footer={showComparison ? "No comparison" : undefined}
          />
        );
      })}
    </div>
  );
}
