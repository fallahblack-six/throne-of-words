import { canonicalLetter } from "../vocabulary/letters";
import { isAcceptedStatus } from "../vocabulary/validate";
import type { CategoryId, VocabFile } from "../vocabulary/types";
import { randomInt } from "./rng";

/** A letter card plus a category card (optionally narrowed to a subcategory). */
export interface Card {
  readonly letter: string;
  readonly categoryId: CategoryId;
  readonly subcategoryId?: string;
}

export const cardKey = (c: Card): string =>
  c.subcategoryId ? `${c.letter}|${c.categoryId}|${c.subcategoryId}` : `${c.letter}|${c.categoryId}`;

export interface CardPool {
  readonly cards: readonly Card[];
  /** Distinct accepted words that can answer the card (used by the bot). */
  wordsFor(card: Card): readonly string[];
  indexOf(card: Card): number;
}

export interface CardPoolOptions {
  readonly level: "category" | "subcategory";
  readonly minWordsPerCard: number;
}

/** Builds every dealable card from a word bank. Order is deterministic (sorted by key). */
export function buildCardPool(file: VocabFile, opts: CardPoolOptions): CardPool {
  const groups = new Map<string, { card: Card; words: Map<string, string> }>();
  for (const e of file.entries) {
    if (!isAcceptedStatus(e.status)) continue;
    const letter = canonicalLetter(file.language, e.initial_letter); // alef and alef-madda are one card
    const card: Card = opts.level === "subcategory"
      ? { letter, categoryId: e.category_id, subcategoryId: e.subcategory_id }
      : { letter, categoryId: e.category_id };
    const key = cardKey(card);
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { card, words: new Map() }));
    if (!g.words.has(e.normalized)) g.words.set(e.normalized, e.word);
  }
  const usable = [...groups.entries()]
    .filter(([, g]) => g.words.size >= opts.minWordsPerCard)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  if (usable.length === 0) throw new Error("No card can be built from this word bank.");
  const cards = usable.map(([, g]) => g.card);
  const words = new Map(usable.map(([k, g]) => [k, [...g.words.values()]]));
  const index = new Map(usable.map(([k], i) => [k, i]));
  return {
    cards,
    wordsFor: (card) => words.get(cardKey(card)) ?? [],
    indexOf: (card) => index.get(cardKey(card)) ?? -1,
  };
}

/** Deals a random card, never the same as the previous one (when more than one exists). */
export function dealCard(pool: CardPool, rngState: number, previous?: Card): { card: Card; rngState: number } {
  const prev = previous ? pool.indexOf(previous) : -1;
  if (prev < 0 || pool.cards.length === 1) {
    const r = randomInt(rngState, pool.cards.length);
    return { card: pool.cards[r.value]!, rngState: r.state };
  }
  const r = randomInt(rngState, pool.cards.length - 1);
  const i = r.value >= prev ? r.value + 1 : r.value;
  return { card: pool.cards[i]!, rngState: r.state };
}
