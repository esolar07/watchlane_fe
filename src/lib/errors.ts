export type ApiErrorCode =
  | "LIMIT_REACHED"
  | "SUBSCRIPTION_REQUIRED"
  | "TRIAL_EXPIRED"
  | "PAYMENT_OVERDUE"
  | "ALREADY_SUBSCRIBED"
  | "BILLING_ACCOUNT_NOT_FOUND"
  | "BILLING_NOT_CONFIGURED"
  | "FEATURE_NOT_AVAILABLE"
  | "VALIDATION_ERROR"
  | "NOT_AUTHORIZED"
  | "ONBOARDING_REQUIRED"
  | "WORKSPACE_REQUIRED"
  | "UNKNOWN";

export interface ApiErrorBody {
  error: string;
  code?: ApiErrorCode;
  feature?: string;
  limit?: number;
  current?: number;
  plan?: string;
  /** ISO date, on TRIAL_EXPIRED. */
  trialEndedAt?: string;
  workspaces?: { id: string; name: string }[];
  /** On a 400 from PUT /api/reports/settings: recipients the backend refused. */
  unauthorizedUserIds?: string[];
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly body: ApiErrorBody;
  constructor(status: number, body: ApiErrorBody) {
    super(body.error || `HTTP ${status}`);
    this.status = status;
    this.code = body.code ?? inferErrorCode(status, body);
    this.body = body;
  }
}

// The backend's 403 entitlement bodies carry no `code`; tell them apart by shape.
function inferErrorCode(status: number, body: ApiErrorBody): ApiErrorCode {
  if (status === 402) return "SUBSCRIPTION_REQUIRED";
  if (status === 403 && typeof body.limit === "number") return "LIMIT_REACHED";
  if (status === 403 && body.feature && body.plan) return "FEATURE_NOT_AVAILABLE";
  return "UNKNOWN";
}

export async function parseHttpError(response: Response, fallback: string): Promise<ApiError> {
  const body = await response.json().catch(() => null);
  const safeBody = isApiErrorBody(body) ? body : { error: fallback };
  if (!safeBody.error) safeBody.error = fallback;
  return new ApiError(response.status, safeBody);
}

function isApiErrorBody(body: unknown): body is ApiErrorBody {
  return Boolean(body) && typeof body === "object";
}

export function isLimitReachedError(thrown: unknown): thrown is ApiError {
  return thrown instanceof ApiError && thrown.code === "LIMIT_REACHED";
}

export function isFeatureUnavailableError(thrown: unknown): thrown is ApiError {
  return thrown instanceof ApiError && thrown.code === "FEATURE_NOT_AVAILABLE";
}

export function isSubscriptionRequiredError(thrown: unknown): thrown is ApiError {
  return thrown instanceof ApiError && thrown.code === "SUBSCRIPTION_REQUIRED";
}

export function isTrialExpiredError(thrown: unknown): thrown is ApiError {
  return thrown instanceof ApiError && thrown.code === "TRIAL_EXPIRED";
}

export function isPaymentOverdueError(thrown: unknown): thrown is ApiError {
  return thrown instanceof ApiError && thrown.code === "PAYMENT_OVERDUE";
}

export function isAlreadySubscribedError(thrown: unknown): thrown is ApiError {
  return thrown instanceof ApiError && thrown.code === "ALREADY_SUBSCRIBED";
}

export function isNotFoundError(thrown: unknown): thrown is ApiError {
  return thrown instanceof ApiError && thrown.status === 404;
}

/** A 403 that isn't about the plan: the user's role doesn't allow it. */
export function isPermissionError(thrown: unknown): thrown is ApiError {
  return thrown instanceof ApiError && thrown.status === 403 && thrown.code !== "FEATURE_NOT_AVAILABLE" && thrown.code !== "LIMIT_REACHED";
}

export function isOnboardingRequiredError(thrown: unknown): thrown is ApiError {
  return thrown instanceof ApiError && thrown.code === "ONBOARDING_REQUIRED";
}
