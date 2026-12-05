import type { LanguageCode } from "./languages";
import { normalizeWord } from "./normalize";
import { isAcceptedStatus } from "./validate";
import type { CategoryId, VocabEntry, VocabFile } from "./types";

export interface WordIndex {
  readonly language: LanguageCode;
  /** True when `word` is an accepted entry of the given category (and subcategory, if given). */
  isAccepted(word: string, categoryId: CategoryId, subcategoryId?: string): boolean;
}

/** Builds a fast lookup over the accepted entries of one language's bank. */
export function buildWordIndex(language: LanguageCode, file: VocabFile): WordIndex {
  const byWord = new Map<string, VocabEntry[]>();
  for (const e of file.entries) {
    if (!isAcceptedStatus(e.status)) continue;
    const list = byWord.get(e.normalized);
    if (list) list.push(e);
    else byWord.set(e.normalized, [e]);
  }
  return {
    language,
    isAccepted(word, categoryId, subcategoryId) {
      const list = byWord.get(normalizeWord(language, word));
      if (!list) return false;
      return list.some(
        (e) => e.category_id === categoryId && (subcategoryId === undefined || e.subcategory_id === subcategoryId),
      );
    },
  };
}
