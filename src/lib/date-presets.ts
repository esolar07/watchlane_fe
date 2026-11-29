export type DatePreset = "today" | "7d" | "30d" | "90d";

export interface DatePresetOption {
  value: DatePreset;
  label: string;
  /** Days of history the preset reaches back. */
  requiredDays: number;
}

export const datePresetOptions: DatePresetOption[] = [
  { value: "today", label: "Today", requiredDays: 1 },
  { value: "7d", label: "7 days", requiredDays: 7 },
  { value: "30d", label: "30 days", requiredDays: 30 },
  { value: "90d", label: "90 days", requiredDays: 90 },
];

/** historyDays null = unlimited. Earliest selectable date is now - historyDays. */
export function isPresetWithinHistory(option: DatePresetOption, historyDays: number | null): boolean {
  return historyDays === null || option.requiredDays <= historyDays;
}

export interface DateRange {
  startDate: string;
  endDate: string;
}

export function getDateRange(preset: DatePreset): DateRange {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  if (preset === "7d") start.setDate(start.getDate() - 6);
  if (preset === "30d") start.setDate(start.getDate() - 29);
  if (preset === "90d") start.setDate(start.getDate() - 89);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
}
