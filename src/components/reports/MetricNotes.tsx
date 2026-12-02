import { AlertTriangle, Clock, Info } from "lucide-react";
import type { SlaMetrics } from "@/types/reporting";

/** "N still within SLA", "N breached and still unanswered", and the reconstruction disclosure. */
export function MetricNotes({ metrics }: { metrics: SlaMetrics }) {
  const notes = [];
  if (metrics.pendingCycles > 0) {
    notes.push(
      <span key="pending" className="inline-flex items-center gap-1.5 text-muted-foreground">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        <span><span className="font-semibold text-foreground">{metrics.pendingCycles.toLocaleString()}</span> still within SLA</span>
      </span>,
    );
  }
  if (metrics.ongoingBreaches > 0) {
    notes.push(
      <span key="ongoing" className="inline-flex items-center gap-1.5 text-destructive">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        <span><span className="font-semibold">{metrics.ongoingBreaches.toLocaleString()}</span> breached and still unanswered</span>
      </span>,
    );
  }
  if (metrics.reconstructedCycles > 0) {
    notes.push(
      <span key="reconstructed" className="inline-flex items-center gap-1.5 text-muted-foreground">
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
        Some older conversations were reconstructed from message history.
      </span>,
    );
  }
  if (notes.length === 0) return null;
  return <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12.5px]">{notes}</div>;
}
