import type { LanguageCode, VocabFile } from "./types";
import { LANGUAGES } from "./languages";

/** Each language is loaded separately; databases are never mixed. */
const loaders: Partial<Record<LanguageCode, () => Promise<{ default: unknown }>>> = {
  fa: () => import("../../../vocabulary/fa.json"),
  en: () => import("../../../vocabulary/en.json"),
};

const cache = new Map<LanguageCode, VocabFile>();

export async function loadVocabulary(lang: LanguageCode): Promise<VocabFile> {
  const cached = cache.get(lang);
  if (cached) return cached;
  const load = loaders[lang];
  if (!load || !LANGUAGES[lang].hasVocabulary) {
    throw new Error(`No vocabulary available yet for language: ${lang}`);
  }
  const mod = await load();
  const data = mod.default as VocabFile;
  cache.set(lang, data);
  return data;
}
