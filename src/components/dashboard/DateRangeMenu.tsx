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

interface DateRangeMenuProps<P extends DatePreset> {
  /** null while a custom range is selected. */
  value: P | null;
  onChange: (next: P) => void;
  /** Limit the menu to these presets (default: all). */
  presets?: readonly P[];
  /**
   * Lock presets beyond the plan's history (default). Pages that get the clamp back from the
   * server and explain it (Reports) turn this off.
   */
  lockBeyondHistory?: boolean;
  /** Adds a "Custom range…" item. */
  onCustom?: () => void;
  /** Trigger label while a custom range is selected. */
  customLabel?: string;
}

/** "Last 7 days ▾". Ranges beyond the plan's history are shown locked with the reason. */
export function DateRangeMenu<P extends DatePreset>({ value, onChange, presets, lockBeyondHistory = true, onCustom, customLabel = "Custom range" }: DateRangeMenuProps<P>) {
  const { isAllowed, lockedReason } = useHistoryLimit();
  const options = datePresetOptions.filter((option) => !presets || presets.includes(option.value as P));
  const allowed = (option: (typeof options)[number]) => !lockBeyondHistory || isAllowed(option);
  const hasLocked = options.some((option) => !allowed(option));
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
          {value === null ? customLabel : presetRangeLabel(value)}
          <ChevronDown className="h-4 w-4 opacity-60" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {options.map((option) => {
          const isOptionAllowed = allowed(option);
          return (
            <DropdownMenuItem key={option.value} disabled={!isOptionAllowed} onClick={() => onChange(option.value as P)}>
              <span className="flex-1">{presetRangeLabel(option.value)}</span>
              {!isOptionAllowed ? <Lock className="h-3.5 w-3.5" aria-label="Locked on your plan" /> : value === option.value && <Check className="h-4 w-4" aria-label="Selected" />}
            </DropdownMenuItem>
          );
        })}
        {onCustom && (
          <DropdownMenuItem onClick={onCustom}>
            <span className="flex-1">Custom range…</span>
            {value === null && <Check className="h-4 w-4" aria-label="Selected" />}
          </DropdownMenuItem>
        )}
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
