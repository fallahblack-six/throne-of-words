import type { LanguageCode } from "../vocabulary/languages";
import { canonicalLetter } from "../vocabulary/letters";
import { normalizeWord } from "../vocabulary/normalize";
import type { VocabEntry, VocabFile } from "../vocabulary/types";
import { isAcceptedStatus } from "../vocabulary/validate";
import type { Card } from "./card-pool";

export type WordRejection = "EMPTY_WORD" | "WRONG_LETTER" | "NOT_IN_CATEGORY";

export type WordValidation =
  | { readonly ok: true; readonly canonicalWord: string }
  | { readonly ok: false; readonly code: WordRejection };

/** Port: decides whether a typed word answers a card. Same instance serves human and bot. */
export interface WordValidator {
  validate(card: Card, rawWord: string): WordValidation;
}

const firstChar = (s: string): string => [...s][0] ?? "";

/**
 * Validates against one language's bank. Accepted statuses only; the 7-day word lock is
 * intentionally absent (it does not apply in Offline). No plural guessing: exact bank words.
 */
export function createWordValidator(language: LanguageCode, file: VocabFile): WordValidator {
  const byWord = new Map<string, VocabEntry[]>();
  for (const e of file.entries) {
    if (!isAcceptedStatus(e.status)) continue;
    const list = byWord.get(e.normalized);
    if (list) list.push(e);
    else byWord.set(e.normalized, [e]);
  }
  return {
    validate(card, rawWord) {
      const n = normalizeWord(language, rawWord);
      if (!n) return { ok: false, code: "EMPTY_WORD" };
      if (canonicalLetter(language, firstChar(n)) !== canonicalLetter(language, card.letter)) return { ok: false, code: "WRONG_LETTER" };
      const hit = byWord.get(n)?.find(
        (e) => e.category_id === card.categoryId && (!card.subcategoryId || e.subcategory_id === card.subcategoryId),
      );
      return hit ? { ok: true, canonicalWord: hit.word } : { ok: false, code: "NOT_IN_CATEGORY" };
    },
  };
}
