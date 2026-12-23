import { BACKEND_CONFIGURED, supabase, syncProfile } from "./supabase";

/** Real accounts through Supabase Auth. Without a configured backend nothing is sent or faked. */
export const AUTH_AVAILABLE = BACKEND_CONFIGURED;
export type AuthError = "email" | "password";
export type AuthResult = { ok: false; reason: "invalid"; errors: AuthError[] } | { ok: false; reason: "unavailable" } | { ok: false; reason: "rejected" | "offline" } | { ok: true; confirm: boolean };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateCredentials(f: { email: string; password: string }): AuthError[] {
  const errors: AuthError[] = [];
  if (!EMAIL.test(f.email.trim())) errors.push("email");
  if (f.password.length < 8) errors.push("password");
  return errors;
}

export async function submitCredentials(f: { email: string; password: string }, mode: "signin" | "signup" = "signin"): Promise<AuthResult> {
  const errors = validateCredentials(f);
  if (errors.length) return { ok: false, reason: "invalid", errors };
  if (!AUTH_AVAILABLE) return { ok: false, reason: "unavailable" };
  try {
    const db = await supabase();
    const cred = { email: f.email.trim(), password: f.password };
    const { data, error } = mode === "signup"
      ? await db.auth.signUp({ ...cred, options: { emailRedirectTo: location.href.split("#")[0]! } })
      : await db.auth.signInWithPassword(cred);
    if (error) return { ok: false, reason: error.name === "AuthRetryableFetchError" ? "offline" : "rejected" };
    await syncProfile();
    return { ok: true, confirm: !data.session };
  } catch { return { ok: false, reason: "offline" }; }
}
