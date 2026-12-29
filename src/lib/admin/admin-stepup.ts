/**
 * Super-admin step-up token storage for the admin console.
 *
 * The backend asks an admin to re-enter their own password before a handful of actions (suspend an organisation,
 * move its permission ceiling, deactivate an owner, correct stock, force-end a technician link). A successful
 * re-entry returns a short-lived token that must be sent in `x-admin-step-up` on the next attempt.
 *
 * The token is kept in `sessionStorage` rather than a cookie: it is not a session, it belongs to one tab's operator,
 * and it should disappear when the tab does. It expires on the server after ten minutes regardless of what is stored
 * here, so a stale value only ever produces one extra prompt.
 */
const STORAGE_KEY = "pd.admin.stepup";

export const ADMIN_STEP_UP_HEADER = "x-admin-step-up";

type Stored = { token: string; expiresAt: number };

function read(): Stored | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Stored>;
    if (typeof parsed.token !== "string" || typeof parsed.expiresAt !== "number") return null;
    return { token: parsed.token, expiresAt: parsed.expiresAt };
  } catch {
    return null;
  }
}

/** The current token, or null when there is none or it has expired locally. */
export function getStepUpToken(): string | null {
  const stored = read();
  if (!stored) return null;
  if (stored.expiresAt <= Date.now()) {
    clearStepUpToken();
    return null;
  }
  return stored.token;
}

export function setStepUpToken(token: string, expiresInSeconds: number): void {
  if (typeof window === "undefined") return;
  const stored: Stored = { token, expiresAt: Date.now() + expiresInSeconds * 1000 };
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch {
    // Private mode or a full quota: the prompt simply appears again on the next action.
  }
}

export function clearStepUpToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to do.
  }
}

/** Headers to attach to an admin call that may need confirmation. */
export function stepUpHeaders(): Record<string, string> {
  const token = getStepUpToken();
  return token ? { [ADMIN_STEP_UP_HEADER]: token } : {};
}

/**
 * True when an admin API error is the step-up precondition rather than a real failure.
 *
 * `readAdminJson` flattens the error envelope into `"<CODE>: <message>"`, so the code is matched from the message.
 */
export function isStepUpRequired(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return error.message.includes("STEP_UP_REQUIRED");
}
