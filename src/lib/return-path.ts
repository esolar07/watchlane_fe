/**
 * Where to go after signing in. The Microsoft callback always lands on the app root (the backend
 * has no return-to parameter), so the path is kept in sessionStorage for the length of the
 * sign-in round trip in this tab.
 */
const STORAGE_KEY = "watchlane.returnTo";
const NOT_RETURNABLE = ["/login", "/signup", "/onboarding", "/dashboard"];

/** Same-origin app paths only ("/reports/weekly/abc?x=1"); never "//evil.com" or "https://…". */
export function isSafeReturnPath(path: string | null | undefined): path is string {
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return false;
  const pathname = path.split(/[?#]/)[0];
  return !NOT_RETURNABLE.some((blocked) => pathname === blocked || pathname.startsWith(`${blocked}/`));
}

export function rememberReturnPath(path: string | null | undefined): void {
  if (!isSafeReturnPath(path)) return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, path);
  } catch {
    // Storage blocked: the user lands on the dashboard instead.
  }
}

export function peekReturnPath(): string | null {
  try {
    const stored = window.sessionStorage.getItem(STORAGE_KEY);
    return isSafeReturnPath(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function clearReturnPath(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** /login?next=<path> for a signed-out visitor to `path`. */
export function loginUrlFor(path: string): string {
  return isSafeReturnPath(path) ? `/login?next=${encodeURIComponent(path)}` : "/login";
}

/** Report links from emails get a dedicated sign-in screen. */
export function isWeeklyReportPath(path: string | null | undefined): boolean {
  return Boolean(path && /^\/reports\/weekly\/[^/?#]+\/?(?:[?#].*)?$/.test(path));
}
