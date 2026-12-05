import type { LanguageCode } from "./languages";

/**
 * Language-specific normalization used to compare player input with the word bank.
 * Verified by tests to reproduce the `normalized` field of every entry in the fa/en banks.
 * Turkish and Arabic rules will be added together with their word banks.
 */
export function normalizeWord(language: LanguageCode, input: string): string {
  let s = input.normalize("NFC").trim();
  if (language === "fa") {
    s = s
      .replace(/\u064A/g, "\u06CC") // Arabic yeh -> Persian yeh
      .replace(/\u0643/g, "\u06A9") // Arabic kaf -> Persian keheh
      .replace(/\u0640/g, "") // tatweel
      .replace(/\u200C/g, " ") // ZWNJ -> space (matches the bank)
      .replace(/\s+/g, " ");
    return s;
  }
  if (language === "en") return s.toLowerCase().replace(/\s+/g, " ");
  throw new Error(`No normalization rules for language "${language}" yet.`);
}
