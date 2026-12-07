/**
 * Account system interface. There is no backend yet, so nothing can really sign in:
 * every valid attempt fails honestly with "unavailable" and nothing is sent, stored or faked.
 * When a backend exists, only `submitCredentials` changes (and AUTH_AVAILABLE becomes true).
 */
export const AUTH_AVAILABLE = false;
export type AuthError = "email" | "password";
export type AuthResult = { ok: false; reason: "invalid"; errors: AuthError[] } | { ok: false; reason: "unavailable" } | { ok: true };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateCredentials(f: { email: string; password: string }): AuthError[] {
  const errors: AuthError[] = [];
  if (!EMAIL.test(f.email.trim())) errors.push("email");
  if (f.password.length < 8) errors.push("password");
  return errors;
}

export async function submitCredentials(f: { email: string; password: string }): Promise<AuthResult> {
  const errors = validateCredentials(f);
  if (errors.length) return { ok: false, reason: "invalid", errors };
  if (!AUTH_AVAILABLE) return { ok: false, reason: "unavailable" };
  return { ok: true }; // unreachable until a real backend is connected
}
