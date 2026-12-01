import { AlertTriangle, CheckCircle2, Clock, Hourglass, RefreshCw, Trash2, XCircle, type LucideIcon } from "lucide-react";
import { formatMinutes, cn } from "@/lib/utils";
import type { ActivityItem } from "@/types/dashboard";

const DEFAULT_MAX_ITEMS = 8;

export interface TeamActivity {
  /** Shown on sync rows; omit when the card shows a single team. */
  teamName?: string;
  item: ActivityItem;
}

type Tone = "destructive" | "warning" | "success" | "info" | "muted";

const TONE_CLASS: Record<Tone, string> = {
  destructive: "bg-destructive/12 text-destructive",
  warning: "bg-warning/12 text-warning",
  success: "bg-success/12 text-success",
  info: "bg-info/12 text-info",
  muted: "bg-muted text-muted-foreground",
};

interface Presentation {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  detail: string;
}

function present({ item, teamName }: TeamActivity): Presentation {
  switch (item.type) {
    case "breach":
    case "overdue":
      return { icon: AlertTriangle, tone: "destructive", title: `SLA breached: ${item.subject}`, detail: `${item.ownerName} · ${formatMinutes(item.minutesOverdue)} overdue` };
    case "at_risk":
      return { icon: Clock, tone: "warning", title: `At risk: ${item.subject}`, detail: `${item.ownerName} · ${formatMinutes(item.minutesRemaining)} remaining` };
    case "covered":
      return {
        icon: CheckCircle2, tone: "success", title: `Responded: ${item.subject}`,
        detail: typeof item.responseMinutes === "number" ? `${item.ownerName} · responded in ${formatMinutes(item.responseMinutes)}` : item.ownerName,
      };
    case "late_response":
      return { icon: Hourglass, tone: "warning", title: `Late reply: ${item.subject}`, detail: `${item.ownerName} · ${formatMinutes(item.minutesOverdue)} late` };
    case "dismissed":
      return { icon: Trash2, tone: "muted", title: `Deleted: ${item.subject}`, detail: item.ownerName };
    case "sync_success":
      return { icon: RefreshCw, tone: "info", title: "Mailbox synced", detail: [item.emailAddress, teamName].filter(Boolean).join(" · ") };
    case "sync_failed":
      return { icon: XCircle, tone: "destructive", title: "Mailbox sync failed", detail: [item.emailAddress, teamName].filter(Boolean).join(" · ") };
  }
}

function shortAge(iso: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

function isToday(iso: string): boolean {
  return new Date(iso).toDateString() === new Date().toDateString();
}

/**
 * Newest activity first (across the workspace's teams on the dashboard, one team on its Overview).
 * maxItems above the default scrolls inside the card (e.g. a team's full feed). */
export function RecentActivityCard({ activity, maxItems = DEFAULT_MAX_ITEMS }: { activity: TeamActivity[]; maxItems?: number }) {
  const sorted = [...activity].sort((a, b) => b.item.timestamp.localeCompare(a.item.timestamp));
  const todayCount = sorted.filter((entry) => isToday(entry.item.timestamp)).length;
  return (
    <section className="rounded-lg border bg-card text-card-foreground">
      <header className="flex items-center justify-between gap-3 border-b px-4 py-3.5">
        <h2 className="text-[13px] font-semibold tracking-[-0.01em]">Recent activity</h2>
        <span className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">{todayCount} today</span>
      </header>
      {sorted.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-muted-foreground">No activity yet. Replies, breaches and syncs show up here.</p>
      ) : (
        <ul className={cn("divide-y px-4", maxItems > DEFAULT_MAX_ITEMS && "max-h-[480px] overflow-y-auto")}>
          {sorted.slice(0, maxItems).map((entry, index) => {
            const { icon: Icon, tone, title, detail } = present(entry);
            return (
              <li key={`${entry.item.type}-${entry.item.timestamp}-${index}`} className="flex gap-3 py-3.5">
                <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", TONE_CLASS[tone])}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{title}</p>
                  <p className="truncate font-mono text-xs text-muted-foreground">{detail}</p>
                </div>
                <time dateTime={entry.item.timestamp} className="shrink-0 font-mono text-xs text-muted-foreground">
                  {shortAge(entry.item.timestamp)}
                </time>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
