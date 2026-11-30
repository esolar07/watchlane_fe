import { ArrowDown, ArrowUp } from "lucide-react";
import type { ReactNode } from "react";
import { HelpTooltip } from "@/components/ui/help-tooltip";
import { cn } from "@/lib/utils";

export interface KpiDelta {
  /** e.g. "8m faster", "2.1 pts", "+184" */
  text: string;
  direction: "up" | "down" | "flat";
  tone: "good" | "bad" | "neutral";
}

interface KpiCardProps {
  label: string;
  help: string;
  helpLink: string;
  value: string;
  /** Small suffix after the value, e.g. "%" or "/ 5". */
  unit?: string;
  valueClassName?: string;
  delta?: KpiDelta | null;
  /** e.g. "vs prior 7 days" */
  comparisonLabel?: string;
  /** Shown instead of a delta. */
  footer?: ReactNode;
}

const TONE_CLASS: Record<KpiDelta["tone"], string> = {
  good: "text-success",
  bad: "text-destructive",
  neutral: "text-foreground",
};

export function KpiCard({ label, help, helpLink, value, unit, valueClassName, delta, comparisonLabel, footer }: KpiCardProps) {
  const Arrow = delta?.direction === "down" ? ArrowDown : ArrowUp;
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-5 text-card-foreground">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        <HelpTooltip label={label} description={help} helpLink={helpLink} />
      </div>
      <p className="flex items-baseline gap-1">
        <span className={cn("font-mono text-3xl font-semibold tracking-tight tabular-nums", valueClassName)}>{value}</span>
        {unit && <span className="font-mono text-base text-muted-foreground">{unit}</span>}
      </p>
      <div className="min-h-5 text-sm">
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
