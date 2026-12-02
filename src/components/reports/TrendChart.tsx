"use client";

import { useEffect, useRef, useState } from "react";
import { formatPercent } from "@/lib/reporting";
import { cn } from "@/lib/utils";
import type { TrendPoint } from "@/types/reporting";

const LINE_HEIGHT = 200;
const BAR_HEIGHT = 56;
const GAP = 18;
const AXIS_HEIGHT = 22;
const LEFT = 44;
const RIGHT = 12;
const TOP = 8;

function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

/** Weekly when buckets are ~7 days apart; the backend picks the granularity. */
export function trendGranularity(points: TrendPoint[]): "day" | "week" {
  if (points.length < 2) return "day";
  const gap = new Date(points[1].bucketStart).getTime() - new Date(points[0].bucketStart).getTime();
  return gap >= 6 * 86400000 ? "week" : "day";
}

function bucketLabel(iso: string, granularity: "day" | "week"): string {
  const text = new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return granularity === "week" ? `Week of ${text}` : text;
}

/** A floor that's a multiple of 5 below the lowest value, so movement stays visible. */
function complianceFloor(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.max(0, Math.min(90, Math.floor((Math.min(...values) - 2) / 5) * 5));
}

/**
 * SLA compliance per bucket (line) above breached conversations per bucket (bars). Two panels
 * on one shared time axis rather than one plot with two y-scales.
 */
export function TrendChart({ points }: { points: TrendPoint[] }) {
  const [containerRef, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const granularity = trendGranularity(points);

  const plotWidth = Math.max(0, width - LEFT - RIGHT);
  const step = points.length > 0 ? plotWidth / points.length : 0;
  const xCenter = (index: number) => LEFT + step * index + step / 2;

  const compliance = points.map((point) => point.metrics.slaCompliancePercent);
  const known = compliance.filter((value): value is number => value !== null);
  const floor = complianceFloor(known);
  const yLine = (value: number) => TOP + (1 - (value - floor) / (100 - floor || 1)) * (LINE_HEIGHT - TOP);
  const ticks = [floor, floor + (100 - floor) / 2, 100].map((tick) => Math.round(tick));

  const breaches = points.map((point) => point.metrics.breachedConversations);
  const maxBreaches = Math.max(1, ...breaches);
  const barTop = LINE_HEIGHT + GAP;
  const barWidth = Math.max(2, Math.min(18, step - 4));

  // Line segments break where a bucket had no completed cycles.
  const segments: string[] = [];
  let current: string[] = [];
  compliance.forEach((value, index) => {
    if (value === null) {
      if (current.length) segments.push(current.join(" "));
      current = [];
    } else {
      current.push(`${xCenter(index).toFixed(1)},${yLine(value).toFixed(1)}`);
    }
  });
  if (current.length) segments.push(current.join(" "));

  const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor(plotWidth / 70))));
  const height = barTop + BAR_HEIGHT + AXIS_HEIGHT;
  const hovered = hover === null ? null : points[hover];

  return (
    <div ref={containerRef} className="relative w-full">
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`SLA compliance and breached conversations per ${granularity}. Details in the table view.`}
          onMouseLeave={() => setHover(null)}
          onMouseMove={(event) => {
            const x = event.clientX - event.currentTarget.getBoundingClientRect().left - LEFT;
            const index = Math.floor(x / (step || 1));
            setHover(index >= 0 && index < points.length ? index : null);
          }}
          className="block select-none"
        >
          {/* Compliance panel */}
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={LEFT} x2={width - RIGHT} y1={yLine(tick)} y2={yLine(tick)} className="stroke-border" strokeDasharray="2 4" />
              <text x={LEFT - 8} y={yLine(tick)} dy="0.32em" textAnchor="end" className="fill-muted-foreground font-mono text-[11px]">{tick}%</text>
            </g>
          ))}
          {hover !== null && (
            <rect x={LEFT + step * hover} y={TOP} width={step} height={barTop + BAR_HEIGHT - TOP} className="fill-muted" opacity={0.6} />
          )}
          {segments.map((segment) => (
            <polyline key={segment} points={segment} fill="none" className="stroke-primary" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {compliance.map((value, index) => {
            // Dots only where a line can't show the value (an isolated point) or on hover.
            const isolated = (compliance[index - 1] ?? null) === null && (compliance[index + 1] ?? null) === null;
            return value !== null && (isolated || hover === index);
          }).map((show, index) => show && (
            <circle key={index} cx={xCenter(index)} cy={yLine(compliance[index]!)} r={4} className="fill-card stroke-primary" strokeWidth={2} />
          ))}

          {/* Breaches panel */}
          <text x={LEFT - 8} y={barTop + 4} dy="0.32em" textAnchor="end" className="fill-muted-foreground font-mono text-[11px]">{maxBreaches}</text>
          <line x1={LEFT} x2={width - RIGHT} y1={barTop + BAR_HEIGHT} y2={barTop + BAR_HEIGHT} className="stroke-border" />
          {breaches.map((count, index) => {
            if (count === 0) return null;
            const barHeight = Math.max(2, (count / maxBreaches) * (BAR_HEIGHT - 4));
            return (
              <rect
                key={index}
                x={xCenter(index) - barWidth / 2}
                y={barTop + BAR_HEIGHT - barHeight}
                width={barWidth}
                height={barHeight}
                rx={Math.min(3, barWidth / 2)}
                className="fill-destructive"
                opacity={0.75}
              />
            );
          })}

          {/* Shared time axis */}
          {points.map((point, index) => index % labelEvery === 0 && (
            <text key={point.bucketStart} x={xCenter(index)} y={height - 6} textAnchor="middle" className="fill-muted-foreground font-mono text-[11px]">
              {new Date(point.bucketStart).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
            </text>
          ))}
        </svg>
      )}
      {hovered && hover !== null && (
        <div
          role="status"
          className={cn("pointer-events-none absolute top-2 z-10 rounded-md border bg-popover px-3 py-2 text-xs shadow-md")}
          style={xCenter(hover) > width / 2 ? { right: width - xCenter(hover) + 12 } : { left: xCenter(hover) + 12 }}
        >
          <p className="font-medium">{bucketLabel(hovered.bucketStart, granularity)}</p>
          <p className="mt-1 flex items-center gap-1.5">
            <span aria-hidden="true" className="h-0.5 w-3 rounded bg-primary" />
            Compliance <span className="ml-auto pl-3 font-mono">{formatPercent(hovered.metrics.slaCompliancePercent)}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2 w-2 rounded-sm bg-destructive/75" />
            Breached <span className="ml-auto pl-3 font-mono">{hovered.metrics.breachedConversations}</span>
          </p>
        </div>
      )}
    </div>
  );
}

/** The same data as a table, for screen readers and exact values. */
export function TrendTable({ points }: { points: TrendPoint[] }) {
  const granularity = trendGranularity(points);
  return (
    <div className="max-h-80 overflow-auto">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-card">
          <tr className="border-b text-left text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            <th scope="col" className="px-4 py-2 font-medium">{granularity === "week" ? "Week of" : "Day"}</th>
            <th scope="col" className="px-4 py-2 font-medium">SLA compliance</th>
            <th scope="col" className="px-4 py-2 font-medium">Received</th>
            <th scope="col" className="px-4 py-2 font-medium">Breached</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.bucketStart} className="border-b last:border-b-0">
              <td className="px-4 py-2">{new Date(point.bucketStart).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</td>
              <td className="px-4 py-2 font-mono">{formatPercent(point.metrics.slaCompliancePercent)}</td>
              <td className="px-4 py-2 font-mono">{point.metrics.conversationsReceived.toLocaleString()}</td>
              <td className="px-4 py-2 font-mono">{point.metrics.breachedConversations.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
