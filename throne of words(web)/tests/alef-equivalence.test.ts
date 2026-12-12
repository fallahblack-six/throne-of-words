import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { canonicalLetter } from "../src/shared/vocabulary/letters";
import { buildCardPool } from "../src/shared/offline/card-pool";
import { createWordValidator } from "../src/shared/offline/word-validator";
import { isAcceptedStatus } from "../src/shared/vocabulary/validate";
import type { VocabFile } from "../src/shared/vocabulary/types";

const fa = JSON.parse(readFileSync(fileURLToPath(new URL("../data/vocabulary/fa.json", import.meta.url)), "utf8")) as VocabFile;
const ALEF = "\u0627", MADDA = "\u0622";

describe("Persian alef and alef-madda are one letter", () => {
  it("both map to the alef-madda card; other letters and English are untouched", () => {
    expect(canonicalLetter("fa", ALEF)).toBe(MADDA);
    expect(canonicalLetter("fa", MADDA)).toBe(MADDA);
    expect(canonicalLetter("fa", "\u0628")).toBe("\u0628");
    expect(canonicalLetter("en", "A")).toBe("A");
  });
  it("the card pool has no separate alef card any more", () => {
    const pool = buildCardPool(fa, { level: "category", minWordsPerCard: 1 });
    expect(pool.cards.some((c) => c.letter === ALEF)).toBe(false);
    expect(pool.cards.some((c) => c.letter === MADDA)).toBe(true);
  });
  it("the card words (bot) include words starting with either form", () => {
    const pool = buildCardPool(fa, { level: "category", minWordsPerCard: 1 });
    const card = pool.cards.find((c) => c.letter === MADDA && pool.wordsFor(c).some((w) => w.startsWith(ALEF)) && pool.wordsFor(c).some((w) => w.startsWith(MADDA)));
    expect(card).toBeTruthy();
  });
  it("a word starting with alef or alef-madda is accepted on the same card", () => {
    const v = createWordValidator("fa", fa);
    const e1 = fa.entries.find((e) => e.initial_letter === ALEF && isAcceptedStatus(e.status))!;
    const e2 = fa.entries.find((e) => e.initial_letter === MADDA && e.category_id === e1.category_id && isAcceptedStatus(e.status))!;
    const card = { letter: MADDA, categoryId: e1.category_id } as const;
    expect(v.validate(card, e1.word).ok).toBe(true);
    expect(v.validate(card, e2.word).ok).toBe(true);
    expect(v.validate({ letter: ALEF, categoryId: e1.category_id }, e2.word).ok).toBe(true);
  });
});
