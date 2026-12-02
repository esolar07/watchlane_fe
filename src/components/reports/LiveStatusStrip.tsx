import { cn } from "@/lib/utils";
import type { LiveMailboxStatus } from "@/types/reporting";

/** Right-now counts, independent of the selected period. */
export function LiveStatusStrip({ live }: { live: LiveMailboxStatus }) {
  const cells = [
    { value: live.openConversations, label: "Open", hint: "conversations awaiting reply", tone: "" },
    { value: live.atRiskConversations, label: "At risk", hint: "approaching SLA", tone: live.atRiskConversations > 0 ? "text-warning" : "" },
    { value: live.overdueConversations, label: "Overdue", hint: "past SLA, unanswered", tone: live.overdueConversations > 0 ? "text-destructive" : "" },
  ];
  return (
    <section aria-label="Live now" className="grid overflow-hidden rounded-lg border bg-card sm:grid-cols-[auto_1fr_1fr_1fr]">
      <div className="flex items-center gap-2 border-b px-5 py-4 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted-foreground sm:border-r sm:border-b-0">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-success" />
        Live now
      </div>
      {cells.map((cell, index) => (
        <div key={cell.label} className={cn("px-5 py-4", index > 0 && "border-t sm:border-t-0 sm:border-l")}>
          <p className="flex items-baseline gap-2">
            <span className={cn("font-mono text-[26px] font-semibold leading-none tabular-nums", cell.tone)}>{cell.value.toLocaleString()}</span>
            <span className="text-sm font-medium">{cell.label}</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{cell.hint}</p>
        </div>
      ))}
    </section>
  );
}
