import type { LanguageCode, VocabFile } from "../../shared/vocabulary";

/** Word banks are lazy chunks: only the chosen language is downloaded. Content is never modified. */
export async function loadVocabulary(language: LanguageCode): Promise<VocabFile> {
  if (language === "fa") return (await import("../../../data/vocabulary/fa.json")).default as unknown as VocabFile;
  if (language === "en") return (await import("../../../data/vocabulary/en.json")).default as unknown as VocabFile;
  throw new Error(`No word bank for "${language}" yet.`);
}
