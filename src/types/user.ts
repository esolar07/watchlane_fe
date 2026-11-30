export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  onboardingCompletedAt: string | null;
  /** null once the free trial has expired (or the account has no plan). */
  currentPlan: { slug: string; name: string } | null;
  /** ISO date. Set during the trial and kept after it expires; null for paid users. */
  trialEndsAt: string | null;
  /** true → the free trial is over and the user must choose a plan. */
  trialExpired: boolean;
}

export type User = AuthenticatedUser;
