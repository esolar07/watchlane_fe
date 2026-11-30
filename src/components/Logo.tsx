import Image from "next/image";
import { cn } from "@/lib/utils";

/** Wordmark artwork is 420 × 96. */
const WORDMARK_RATIO = 420 / 96;

interface LogoProps {
  /** Rendered height in px; width follows the artwork's ratio. */
  height?: number;
  /**
   * "auto" follows the app theme (navy art in light mode, light art in dark mode).
   * "on-dark" always uses the light art, for dark or colored panels.
   */
  tone?: "auto" | "on-dark";
  priority?: boolean;
  className?: string;
}

/**
 * Watchlane wordmark. In "auto" both versions are rendered and CSS shows the right one, so it
 * is correct on first paint without waiting for the theme to load.
 */
export function Logo({ height = 28, tone = "auto", priority, className }: LogoProps) {
  const width = Math.round(height * WORDMARK_RATIO);
  const shared = { width, height, priority, style: { width, height } } as const;
  if (tone === "on-dark") {
    return <Image src="/logo-wordmark-dark-bg.svg" alt="Watchlane" {...shared} className={cn("shrink-0", className)} />;
  }
  return (
    <>
      <Image src="/logo-wordmark.svg" alt="Watchlane" {...shared} className={cn("shrink-0 dark:hidden", className)} />
      <Image src="/logo-wordmark-dark-bg.svg" alt="" aria-hidden="true" {...shared} className={cn("hidden shrink-0 dark:block", className)} />
    </>
  );
}

/** Square app icon (navy tile), works on any background. Used where the wordmark doesn't fit. */
export function LogoMark({ size = 28, priority, className }: { size?: number; priority?: boolean; className?: string }) {
  return (
    <Image
      src="/favicon/favicon.svg"
      alt="Watchlane"
      width={size}
      height={size}
      priority={priority}
      className={cn("shrink-0", className)}
    />
  );
}
