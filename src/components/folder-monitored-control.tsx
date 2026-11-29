"use client";

import { Check, Minus, X, Loader2, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEntitlements } from "@/hooks/useEntitlements";

export type MonitoredState = boolean | null;

interface MonitoredControlProps {
  value: MonitoredState;
  effective: boolean;
  disabled?: boolean;
  loading?: boolean;
  onChange: (next: MonitoredState) => void;
}

// Without folder_monitoring the cycle skips "monitored": turning monitoring off or back to
// inherit is always allowed by the server, turning it on is not.
function nextState(current: MonitoredState, canEnable: boolean): MonitoredState {
  if (!canEnable) return current === false ? null : false;
  if (current === null) return true;
  if (current === true) return false;
  return null;
}

function controlTitle(disabled: boolean | undefined, canEnable: boolean): string {
  if (disabled) return "This folder cannot be edited";
  if (!canEnable) return "Folder monitoring isn't included in your plan. You can still turn monitoring off.";
  return "Click to cycle: inherit → monitored → not monitored";
}

function stateLabel(value: MonitoredState, effective: boolean): string {
  if (value === true) return "Monitored";
  if (value === false) return "Not monitored";
  return effective
    ? "Inheriting: monitored"
    : "Inheriting: not monitored";
}

export function FolderMonitoredControl({
  value,
  effective,
  disabled,
  loading,
  onChange,
}: MonitoredControlProps) {
  const label = stateLabel(value, effective);
  const canEnable = useEntitlements().hasFeature("folder_monitoring");

  const styles =
    value === true
      ? "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-900/50"
      : value === false
      ? "bg-muted text-muted-foreground border-border"
      : effective
      ? "bg-green-50 text-green-700/80 italic border-green-200/60 dark:bg-green-900/15 dark:text-green-400/80"
      : "bg-muted/60 text-muted-foreground italic border-dashed";

  const Icon =
    loading ? Loader2 : value === true ? Check : value === false ? X : Minus;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={value === true ? "true" : value === false ? "false" : "mixed"}
      aria-label={`Monitoring: ${label}. Click to change.`}
      onClick={() => !disabled && !loading && onChange(nextState(value, canEnable))}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
        "disabled:cursor-not-allowed disabled:opacity-60",
        styles,
      )}
      title={controlTitle(disabled, canEnable)}
    >
      <Icon
        className={cn("h-3 w-3 shrink-0", loading && "animate-spin")}
      />
      <span>{label}</span>
      {!canEnable && !disabled && <Lock className="h-3 w-3 shrink-0 opacity-70" aria-label="Locked on your plan" />}
    </button>
  );
}
