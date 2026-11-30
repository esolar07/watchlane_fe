"use client";

import Link from "next/link";
import { CalendarDays, Check, ChevronDown, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useHistoryLimit } from "@/hooks/useHistoryLimit";
import { datePresetOptions, presetRangeLabel, type DatePreset } from "@/lib/date-presets";

/** "Last 7 days ▾". Ranges beyond the plan's history are shown locked with the reason. */
export function DateRangeMenu({ value, onChange }: { value: DatePreset; onChange: (next: DatePreset) => void }) {
  const { isAllowed, lockedReason } = useHistoryLimit();
  const hasLocked = datePresetOptions.some((option) => !isAllowed(option));
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
          {presetRangeLabel(value)}
          <ChevronDown className="h-4 w-4 opacity-60" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {datePresetOptions.map((option) => {
          const allowed = isAllowed(option);
          return (
            <DropdownMenuItem key={option.value} disabled={!allowed} onClick={() => onChange(option.value)}>
              <span className="flex-1">{presetRangeLabel(option.value)}</span>
              {!allowed ? <Lock className="h-3.5 w-3.5" aria-label="Locked on your plan" /> : value === option.value && <Check className="h-4 w-4" aria-label="Selected" />}
            </DropdownMenuItem>
          );
        })}
        {hasLocked && (
          <>
            <DropdownMenuSeparator />
            <p className="px-2 py-1.5 text-xs text-muted-foreground">
              {lockedReason}{" "}
              <Link href="/pricing" className="font-medium text-primary hover:underline">View plans</Link>
            </p>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
