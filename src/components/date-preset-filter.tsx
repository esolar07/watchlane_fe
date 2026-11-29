"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useHistoryLimit } from "@/hooks/useHistoryLimit";
import { datePresetOptions, type DatePreset, type DatePresetOption } from "@/lib/date-presets";
import { cn } from "@/lib/utils";

interface DatePresetFilterProps {
  value: DatePreset;
  onChange: (next: DatePreset) => void;
  className?: string;
}

/** Button-group date picker; presets beyond the plan's history window are locked. */
export function DatePresetFilter({ value, onChange, className }: DatePresetFilterProps) {
  const { isAllowed, lockedReason } = useHistoryLimit();
  return (
    <div className="flex items-center rounded-lg border bg-card p-0.5">
      {datePresetOptions.map((option) =>
        isAllowed(option) ? (
          <Button
            key={option.value}
            variant={value === option.value ? "default" : "ghost"}
            size="sm"
            onClick={() => onChange(option.value)}
            className={cn("rounded-md px-3 text-xs font-medium", className, value !== option.value && "text-muted-foreground")}
          >
            {option.label}
          </Button>
        ) : (
          <LockedPreset key={option.value} option={option} reason={lockedReason} className={className} />
        ),
      )}
    </div>
  );
}

function LockedPreset({ option, reason, className }: { option: DatePresetOption; reason: string; className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex" tabIndex={0} aria-label={`${option.label} locked. ${reason}`}>
          <Button variant="ghost" size="sm" disabled className={cn("rounded-md px-3 text-xs font-medium text-muted-foreground opacity-60", className)}>
            {option.label}
            <Lock className="ml-1 h-3 w-3" aria-hidden="true" />
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent>
        <p className="text-xs">
          {reason}{" "}
          <Link href="/pricing" className="underline">View plans</Link>
        </p>
      </TooltipContent>
    </Tooltip>
  );
}
