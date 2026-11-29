export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  onboardingCompletedAt: string | null;
  /** null = new user not yet activated on a plan. */
  currentPlan: { slug: string; name: string } | null;
}

export type User = AuthenticatedUser;
