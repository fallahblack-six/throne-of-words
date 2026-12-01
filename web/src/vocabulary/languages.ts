import type { LanguageCode } from "./types";

export interface LanguageInfo {
  code: LanguageCode;
  name: string;
  dir: "ltr" | "rtl";
  /** true when a vocabulary JSON file exists in /vocabulary */
  hasVocabulary: boolean;
}

export const LANGUAGES: Record<LanguageCode, LanguageInfo> = {
  fa: { code: "fa", name: "فارسی", dir: "rtl", hasVocabulary: true },
  en: { code: "en", name: "English", dir: "ltr", hasVocabulary: true },
  tr: { code: "tr", name: "Türkçe", dir: "ltr", hasVocabulary: false },
  ar: { code: "ar", name: "العربية", dir: "rtl", hasVocabulary: false },
};
