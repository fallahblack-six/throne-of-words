import { readFileSync } from "node:fs";
import type { Clock } from "../src/shared/engine/types";
import { parseOfflineConfig, type OfflineMatchConfig } from "../src/shared/offline";
import type { LanguageCode, VocabFile } from "../src/shared/vocabulary";

export class FakeClock implements Clock {
  constructor(public t = 0) {}
  now(): number { return this.t; }
}

const read = (rel: string): unknown => JSON.parse(readFileSync(new URL(rel, import.meta.url), "utf8"));

export const realBank = (lang: LanguageCode): VocabFile => read(`../data/vocabulary/${lang}.json`) as VocabFile;
export const realConfig = (): OfflineMatchConfig => parseOfflineConfig(read("../data/config/offline.json"));

/** Tiny deterministic bank: cards are (c, ANIMAL) and (d, ANIMAL). */
export function tinyBank(): VocabFile {
  const e = (word: string, letter: string, sub: string) => ({
    word, normalized: word, initial_letter: letter, category_id: "ANIMAL" as const,
    subcategory_id: sub, status: "curated_candidate" as const, sources: [],
  });
  return {
    schema_version: "3", language: "en", project: "tiny",
    categories: { ANIMAL: { name: "Animals", subcategories: { DOMESTIC: "d", WILD: "w" } } },
    entries: [
      e("cat", "c", "DOMESTIC"), e("cow", "c", "DOMESTIC"), e("camel", "c", "WILD"),
      e("dog", "d", "DOMESTIC"), e("duck", "d", "DOMESTIC"), e("deer", "d", "WILD"),
      { ...e("dolphin", "d", "WILD"), status: "rejected_fragment" as const },
    ],
  };
}

export const tinyConfig = (over: Partial<OfflineMatchConfig> = {}): OfflineMatchConfig => ({
  entryFee: 50, cardsPerMatch: 3, cardTimeMs: 10_000, pointsPerCard: 1, maxSuddenDeathCards: 2,
  cardLevel: "category", minWordsPerCard: 3,
  bot: { answerChance: 0, minDelayMs: 1000, maxDelayMs: 1000 }, ...over,
});

/** A valid word for the card currently shown in the tiny bank. */
export const tinyAnswer = (letter: string): string => (letter === "c" ? "cat" : "dog");
