import { cn } from "@/lib/utils";

/** Watchlane logo bars, animated. Use PageLoader for a whole page; use this inside cards. */
export function LogoLoader({ className }: { className?: string }) {
  return (
    <svg
      role="img"
      aria-label="Loading"
      viewBox="118 82 64 96"
      className={cn("logo-loader h-24 w-16", className)}
    >
      <rect className="fill-[#1E334B] dark:fill-[#E8EEF5]" x="122.75" y="86.13" width="9.67" height="88.18" />
      <g className="fill-[#B95453] dark:fill-[#D87170]">
        <rect x="145.02" y="86.13" width="9.67" height="47.75" />
        <rect x="145.31" y="145.02" width="9.38" height="29" />
      </g>
      <rect className="fill-[#637480] dark:fill-[#8C9AA8]" x="167.58" y="86.13" width="9.38" height="87.89" />
    </svg>
  );
}

/** LogoLoader centered in the app's content area (the positioned wrapper in AppShell), whatever sits above it. */
export function PageLoader() {
  return (
    <div className="pointer-events-none absolute inset-0 m-0! flex items-center justify-center">
      <LogoLoader />
    </div>
  );
}
