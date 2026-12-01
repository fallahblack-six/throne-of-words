import { VALID_STATUSES, type LanguageCode, type VocabEntry, type VocabFile } from "./types";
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
  if (!load || !LANGUAGES[lang].status === "available") {
    throw new Error(`No vocabulary available yet for language: ${lang}`);
  }
  const mod = await load();
  const data = mod.default as VocabFile;
  cache.set(lang, data);
  return data;
}

/** Entries the game may accept as answers (rejected/quarantined ones are excluded). */
export function validEntries(v: VocabFile): VocabEntry[] {
  return v.entries.filter((e) => (VALID_STATUSES as readonly string[]).includes(e.status));
}
