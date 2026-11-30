import { Shield } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";

interface AuthLayoutProps {
  /** Small uppercase label above the headline. */
  eyebrow?: string;
  headline: ReactNode;
  description: string;
  /** Shown under the description on the brand panel (feature list, product preview, ...). */
  showcase: ReactNode;
  /** The form column. */
  children: ReactNode;
}

/**
 * Two-column layout shared by signup and login: brand panel on the left (md and up),
 * form on the right. Below md the panel is hidden and a short intro sits above the form.
 */
export function AuthLayout({ eyebrow, headline, description, showcase, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen bg-background">
      <div className="brand-panel hidden text-brand-foreground md:flex md:w-2/5 lg:w-1/2">
        <div className="flex w-full flex-col gap-10 px-10 py-16 lg:px-12 xl:px-20">
          {/* Block centered in the panel, text left-aligned inside it */}
          <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center text-left">
            <div className="mb-12">
              <Logo height={56} priority />
            </div>
            {eyebrow && (
              <p className="mb-6 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{eyebrow}</p>
            )}
            <h1 className="mb-6 text-2xl font-bold leading-tight tracking-tight lg:text-3xl xl:text-4xl">{headline}</h1>
            <p className="mb-12 text-base leading-relaxed text-muted-foreground lg:text-lg">{description}</p>
            {showcase}
          </div>
          <div className="mx-auto flex w-full max-w-lg items-center gap-2 text-xs text-muted-foreground">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Secure Microsoft authentication. No passwords stored.</span>
          </div>
        </div>
      </div>

      <main className="flex w-full items-center justify-center px-6 sm:px-12 md:w-3/5 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 md:hidden">
            <div className="mb-8">
              <Logo height={32} priority />
            </div>
            {eyebrow && (
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{eyebrow}</p>
            )}
            <p className="mb-3 text-xl font-bold leading-snug tracking-tight text-foreground">{headline}</p>
            <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

/** Microsoft four-square mark for the sign-in buttons. */
export function MicrosoftLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 23 23" fill="none" aria-hidden="true">
      <path d="M1 1h10v10H1z" fill="#F25022" />
      <path d="M12 1h10v10H12z" fill="#7FBA00" />
      <path d="M1 12h10v10H1z" fill="#00A4EF" />
      <path d="M12 12h10v10H12z" fill="#FFB900" />
    </svg>
  );
}
