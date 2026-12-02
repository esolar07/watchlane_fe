/** LinkedIn conversion fired when a new user finishes sign-up (creates their first organization). */
const LINKEDIN_SIGNUP_CONVERSION_ID = 32636642;

type Lintrk = (action: "track", data: { conversion_id: number }) => void;

declare global {
  interface Window {
    lintrk?: Lintrk;
  }
}

/** Reports a completed sign-up to LinkedIn. No-op outside production builds or if the tag is blocked. */
export function trackSignupConversion() {
  if (process.env.NODE_ENV !== "production") return;
  try {
    window.lintrk?.("track", { conversion_id: LINKEDIN_SIGNUP_CONVERSION_ID });
  } catch {
    // Analytics must never break onboarding.
  }
}
