/**
 * Account system interface. There is no backend yet, so nothing can really sign in:
 * every call fails honestly with "unavailable" and nothing is sent, stored or faked.
 * When a backend exists, only `submitAuth` has to change (and AUTH_AVAILABLE becomes true).
 */
export const AUTH_AVAILABLE = false;

export interface AuthFields { mode: "signin" | "register"; name: string; email: string; password: string; confirm: string }
export type AuthError = "name" | "email" | "password" | "confirm";
export type AuthResult = { ok: false; reason: "invalid"; errors: AuthError[] } | { ok: false; reason: "unavailable" } | { ok: true };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateAuth(f: AuthFields): AuthError[] {
  const errors: AuthError[] = [];
  if (f.mode === "register" && (f.name.trim().length < 2 || f.name.trim().length > 24)) errors.push("name");
  if (!EMAIL.test(f.email.trim())) errors.push("email");
  if (f.password.length < 8) errors.push("password");
  if (f.mode === "register" && f.confirm !== f.password) errors.push("confirm");
  return errors;
}

export async function submitAuth(f: AuthFields): Promise<AuthResult> {
  const errors = validateAuth(f);
  if (errors.length) return { ok: false, reason: "invalid", errors };
  if (!AUTH_AVAILABLE) return { ok: false, reason: "unavailable" };
  return { ok: true }; // unreachable until a real backend is connected
}

/** Email + password only (the Login window). Same honesty: validated, then "unavailable"; the password is never stored or sent. */
export async function submitCredentials(f: { email: string; password: string }): Promise<AuthResult> {
  const errors: AuthError[] = [];
  if (!EMAIL.test(f.email.trim())) errors.push("email");
  if (f.password.length < 8) errors.push("password");
  if (errors.length) return { ok: false, reason: "invalid", errors };
  if (!AUTH_AVAILABLE) return { ok: false, reason: "unavailable" };
  return { ok: true }; // unreachable until a real backend is connected
}
