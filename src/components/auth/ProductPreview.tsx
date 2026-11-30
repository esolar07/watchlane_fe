import { cn } from "@/lib/utils";

interface PreviewTile {
  label: string;
  value: string;
  caption: string;
  valueClassName?: string;
}

// Illustrative numbers for the marketing preview; not anyone's real data.
const MAILBOX = "support@acme.co";
const TILES: PreviewTile[] = [
  { label: "Open", value: "128", caption: "across 6 mailboxes" },
  { label: "Overdue", value: "7", caption: "past response window", valueClassName: "text-destructive" },
  { label: "At Risk", value: "14", caption: "due within 1 hour", valueClassName: "text-warning" },
  { label: "Oldest Waiting", value: "6h 12m", caption: "Re: Invoice dispute" },
];

/** A small mock of a mailbox's live snapshot, for the login page's brand panel. */
export function ProductPreview() {
  return (
    <figure
      aria-label="Example of the Watchlane live snapshot"
      className="rounded-xl border bg-card p-6 text-card-foreground shadow-[0_24px_48px_-16px_oklch(0.22_0.015_250/0.18)]"
    >
      <figcaption className="mb-5 flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2.5 font-medium">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-success" aria-hidden="true" />
          <span className="truncate">{MAILBOX}</span>
        </span>
        <span className="shrink-0 rounded-full border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">Live</span>
      </figcaption>
      <div className="grid grid-cols-2 gap-4">
        {TILES.map(({ label, value, caption, valueClassName }) => (
          <div key={label} className="rounded-lg border bg-surface-nested p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
            <p className={cn("mt-2 font-mono text-3xl font-bold tracking-tight tabular-nums", valueClassName)}>{value}</p>
            <p className="mt-2 truncate text-sm text-subtle-foreground">{caption}</p>
          </div>
        ))}
      </div>
    </figure>
  );
}
