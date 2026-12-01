import type { LanguageCode } from "./types";

export interface LanguageInfo {
  code: LanguageCode;
  name: string;
  dir: "ltr" | "rtl";
  /** "available" = vocabulary JSON exists; "pending" = no vocabulary yet (not implemented) */
  status: "available" | "pending";
}

export const LANGUAGES: Record<LanguageCode, LanguageInfo> = {
  fa: { code: "fa", name: "فارسی", dir: "rtl", status: "available" },
  en: { code: "en", name: "English", dir: "ltr", status: "available" },
  tr: { code: "tr", name: "Türkçe", dir: "ltr", status: "pending" },
  ar: { code: "ar", name: "العربية", dir: "rtl", status: "pending" },
};
