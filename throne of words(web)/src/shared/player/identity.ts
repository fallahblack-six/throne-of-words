export const NAME_MIN = 3, NAME_MAX = 16;
export type NameError = "length" | "chars";

/** Trims and unifies spaces, then checks: 3-16 characters; letters, digits, space or _ ; at least one letter. */
export function checkName(raw: string): { ok: true; name: string } | { ok: false; error: NameError } {
  const name = raw.normalize("NFC").replace(/ +/g, " ").trim();
  const length = [...name].length;
  if (length < NAME_MIN || length > NAME_MAX) return { ok: false, error: "length" };
  if (!/^[\p{L}\p{M}\p{N} _\u200c]+$/u.test(name) || !/\p{L}/u.test(name)) return { ok: false, error: "chars" };
  return { ok: true, name };
}
