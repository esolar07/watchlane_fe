"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { REPORT_PRESETS, toCalendarDate, type ReportPeriod } from "@/lib/reporting";
import { cn } from "@/lib/utils";

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

/** Pill-group single select (7d / 30d / 90d, All / Shared / Personal). */
export function Segmented<T extends string>({ label, options, value, onChange }: {
  label: string;
  options: SegmentedOption<T>[];
  value: T | null;
  onChange: (next: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-md border bg-card p-0.5">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-[5px] px-2.5 py-1 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected ? "bg-muted text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

type PeriodChoice = "7d" | "30d" | "90d" | "custom";

const PERIOD_OPTIONS: SegmentedOption<PeriodChoice>[] = [
  ...REPORT_PRESETS.map((preset) => ({ value: preset, label: preset })),
  { value: "custom", label: "Custom" },
];

interface PeriodControlsProps {
  period: ReportPeriod;
  onChange: (next: ReportPeriod) => void;
  /** The window the server actually used, e.g. "Nov 3 – Dec 2, 2026". */
  windowLabel?: string;
  /** Whether the custom range fields are showing (the header's date menu can open them too). */
  editingCustom: boolean;
  onEditingCustomChange: (editing: boolean) => void;
}

export function PeriodControls({ period, onChange, windowLabel, editingCustom, onEditingCustomChange }: PeriodControlsProps) {
  const choice: PeriodChoice = editingCustom || period.kind === "custom" ? "custom" : period.preset;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Segmented
        label="Period"
        options={PERIOD_OPTIONS}
        value={choice}
        onChange={(next) => {
          if (next === "custom") {
            onEditingCustomChange(true);
            return;
          }
          onEditingCustomChange(false);
          onChange({ kind: "preset", preset: next });
        }}
      />
      {editingCustom ? (
        <CustomRangeFields
          period={period}
          onApply={(next) => { onChange(next); onEditingCustomChange(false); }}
          onCancel={() => onEditingCustomChange(false)}
        />
      ) : (
        windowLabel && <span className="text-[13px] text-muted-foreground">{windowLabel}</span>
      )}
    </div>
  );
}

function defaultRange(period: ReportPeriod): { from: string; to: string } {
  if (period.kind === "custom") return { from: period.startDate, to: period.endDate };
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - (Number.parseInt(period.preset, 10) - 1));
  return { from: toCalendarDate(from), to: toCalendarDate(to) };
}

function CustomRangeFields({ period, onApply, onCancel }: {
  period: ReportPeriod;
  onApply: (next: ReportPeriod) => void;
  onCancel: () => void;
}) {
  const [range, setRange] = useState(() => defaultRange(period));
  const today = toCalendarDate(new Date());
  const invalid = !range.from || !range.to || range.from > range.to;

  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!invalid) onApply({ kind: "custom", startDate: range.from, endDate: range.to });
      }}
    >
      <label className="sr-only" htmlFor="report-range-from">From</label>
      <Input
        id="report-range-from"
        type="date"
        value={range.from}
        max={range.to || today}
        onChange={(event) => setRange((current) => ({ ...current, from: event.target.value }))}
        className="h-8 w-[9.5rem]"
      />
      <span className="text-sm text-muted-foreground" aria-hidden="true">–</span>
      <label className="sr-only" htmlFor="report-range-to">To</label>
      <Input
        id="report-range-to"
        type="date"
        value={range.to}
        min={range.from}
        max={today}
        onChange={(event) => setRange((current) => ({ ...current, to: event.target.value }))}
        className="h-8 w-[9.5rem]"
      />
      <Button type="submit" size="sm" disabled={invalid}>Apply</Button>
      <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
    </form>
  );
}
