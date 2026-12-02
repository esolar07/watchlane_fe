import { ArrowDown, ArrowUp } from "lucide-react";
import type { ReactNode } from "react";
import { HelpTooltip } from "@/components/ui/help-tooltip";
import { Sparkline, type SparklineTone } from "@/components/dashboard/Sparkline";
import type { TrendSeries } from "@/hooks/useDashboardTrend";
import { cn } from "@/lib/utils";

export interface KpiDelta {
  /** e.g. "8m faster", "2.1 pts", "+184" */
  text: string;
  direction: "up" | "down" | "flat";
  tone: "good" | "bad" | "neutral";
}

interface KpiCardProps {
  label: string;
  /** Tooltip on the label; omit for a plain label. */
  help?: string;
  helpLink?: string;
  value: string;
  /** Small suffix after the value, e.g. "%" or "/ 5". */
  unit?: string;
  valueClassName?: string;
  delta?: KpiDelta | null;
  /** e.g. "vs prior 7 days" */
  comparisonLabel?: string;
  /** Shown instead of a delta. */
  footer?: ReactNode;
  /** Sparkline for the selected range (omitted for live, right-now values). */
  trend?: TrendSeries;
  trendTone?: SparklineTone;
}

const TONE_CLASS: Record<KpiDelta["tone"], string> = {
  good: "text-success",
  bad: "text-destructive",
  neutral: "text-foreground",
};

export function KpiCard({ label, help, helpLink, value, unit, valueClassName, delta, comparisonLabel, footer, trend, trendTone }: KpiCardProps) {
  const Arrow = delta?.direction === "down" ? ArrowDown : ArrowUp;
  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-card p-4 text-card-foreground">
      <div className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
        {help ? <HelpTooltip label={label} description={help} helpLink={helpLink} /> : label}
      </div>
      <div className="flex items-end justify-between gap-3">
        <p className="flex items-baseline gap-1">
          <span className={cn("font-mono text-[26px] font-semibold leading-none tracking-[-0.02em] tabular-nums", valueClassName)}>{value}</span>
          {unit && <span className="font-mono text-sm text-muted-foreground">{unit}</span>}
        </p>
        {trend && <Sparkline data={trend} tone={trendTone} />}
      </div>
      <div className="min-h-5 text-[11.5px]">
        {delta ? (
          <span className="inline-flex flex-wrap items-center gap-x-1.5">
            <span className={cn("inline-flex items-center gap-0.5 font-medium", TONE_CLASS[delta.tone])}>
              {delta.direction !== "flat" && <Arrow className="h-3.5 w-3.5" aria-hidden="true" />}
              {delta.text}
            </span>
            {comparisonLabel && <span className="text-muted-foreground">{comparisonLabel}</span>}
          </span>
        ) : (
          <span className="text-muted-foreground">{footer}</span>
        )}
      </div>
    </div>
  );
}
