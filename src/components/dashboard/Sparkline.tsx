import { cn } from "@/lib/utils";
import type { TrendSeries } from "@/hooks/useDashboardTrend";

export type SparklineTone = "primary" | "success" | "warning" | "destructive";

const TONE_CLASS: Record<SparklineTone, string> = {
  primary: "text-primary",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
};

interface SparklineProps {
  data: TrendSeries;
  tone?: SparklineTone;
  width?: number;
  height?: number;
  className?: string;
}

/** Line + soft area. Empty slices (null) are skipped; fewer than two points renders nothing. */
export function Sparkline({ data, tone = "primary", width = 120, height = 40, className }: SparklineProps) {
  const points = data
    .map((value, index) => (value === null ? null : { index, value }))
    .filter((point): point is { index: number; value: number } => point !== null);
  if (points.length < 2) return <div aria-hidden="true" style={{ width, height }} className={className} />;

  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 3;
  const x = (index: number) => (index / Math.max(data.length - 1, 1)) * width;
  const y = (value: number) => pad + (1 - (value - min) / span) * (height - pad * 2);
  const line = points.map((point) => `${x(point.index).toFixed(1)},${y(point.value).toFixed(1)}`).join(" ");
  const first = points[0];
  const last = points[points.length - 1];
  const area = `${x(first.index).toFixed(1)},${height} ${line} ${x(last.index).toFixed(1)},${height}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className={cn("shrink-0 overflow-visible", TONE_CLASS[tone], className)}
    >
      <polygon points={area} fill="currentColor" fillOpacity={0.12} />
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
