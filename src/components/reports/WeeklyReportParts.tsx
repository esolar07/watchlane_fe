"use client";

import { CalendarDays, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { WeeklyReportStatus } from "@/types/reporting";

const STATUS_STYLE: Record<WeeklyReportStatus, { label: string; className: string; dot: string }> = {
  DELIVERED: { label: "Delivered", className: "bg-success/12 text-success", dot: "bg-success" },
  DELIVERY_FAILED: { label: "Delivery failed", className: "bg-destructive/12 text-destructive", dot: "bg-destructive" },
  GENERATED: { label: "Generated", className: "border text-muted-foreground", dot: "bg-muted-foreground" },
};

export function StatusBadge({ status }: { status: WeeklyReportStatus }) {
  const style = STATUS_STYLE[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium", style.className)}>
      <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
      {style.label}
    </span>
  );
}

/** "Scope: All ▾" style single-select filter. */
export function FilterMenu<T extends string>({ label, value, options, onChange, icon }: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (next: T) => void;
  /** With an icon the trigger shows only the selected label ("Last 8 weeks"). */
  icon?: "calendar";
}) {
  const selected = options.find((option) => option.value === value);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" aria-label={`${label}: ${selected?.label ?? ""}`}>
          {icon === "calendar" && <CalendarDays className="h-4 w-4" aria-hidden="true" />}
          {icon ? selected?.label : <>{label}: {selected?.label}</>}
          <ChevronDown className="h-4 w-4 opacity-60" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-48">
        <DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(next as T)}>
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>{option.label}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
