export type LanguageCode = "fa" | "en" | "tr" | "ar";

export type LanguageStatus = "available" | "planned";

export interface LanguageInfo {
  readonly code: LanguageCode;
  readonly englishName: string;
  readonly nativeName: string;
  readonly direction: "ltr" | "rtl";
  /** "available": a word bank exists. "planned": architecture ready, bank not added yet. */
  readonly status: LanguageStatus;
}

export const LANGUAGES: readonly LanguageInfo[] = [
  { code: "fa", englishName: "Persian", nativeName: "فارسی", direction: "rtl", status: "available" },
  { code: "en", englishName: "English", nativeName: "English", direction: "ltr", status: "available" },
  { code: "tr", englishName: "Turkish", nativeName: "Türkçe", direction: "ltr", status: "planned" },
  { code: "ar", englishName: "Arabic", nativeName: "العربية", direction: "rtl", status: "planned" },
];
