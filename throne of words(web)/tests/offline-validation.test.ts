import { describe, expect, it } from "vitest";
import { buildCardPool, createOfflineMatch, createWordValidator, OFFLINE_BOT_ID } from "../src/shared/offline";
import type { LanguageCode } from "../src/shared/vocabulary";
import { FakeClock, realBank, realConfig } from "./helpers";

const LANGS: LanguageCode[] = ["fa", "en"];

describe("Offline word validation (real banks)", () => {
  it.each(LANGS)("%s: every bank word the bot could pick is accepted by the same validator", (lang) => {
    const bank = realBank(lang);
    const pool = buildCardPool(bank, { level: "category", minWordsPerCard: 3 });
    const v = createWordValidator(lang, bank);
    for (const card of pool.cards) for (const w of pool.wordsFor(card)) expect(v.validate(card, w), `${card.letter}/${card.categoryId}/${w}`).toMatchObject({ ok: true });
  });

  it("fa: Arabic yeh/kaf, tatweel and spaces normalize like the bank", () => {
    const bank = realBank("fa");
    const v = createWordValidator("fa", bank);
    const entry = bank.entries.find((e) => /[\u06CC\u06A9]/.test(e.normalized) && !e.normalized.includes(" "))!;
    const card = { letter: entry.initial_letter, categoryId: entry.category_id };
    const arabicForm = ` ${entry.word.replace(/\u06CC/g, "\u064A").replace(/\u06A9/g, "\u0643")}\u0640 `;
    expect(v.validate(card, arabicForm)).toMatchObject({ ok: true, canonicalWord: entry.word });
  });

  it("en: case and surrounding spaces are ignored", () => {
    const bank = realBank("en");
    const v = createWordValidator("en", bank);
    const e = bank.entries.find((x) => x.status === "curated_candidate")!;
    expect(v.validate({ letter: e.initial_letter, categoryId: e.category_id }, `  ${e.word.toUpperCase()} `)).toMatchObject({ ok: true });
  });

  it("rejects empty, wrong-letter, wrong-category and rejected-status words; never guesses plurals", () => {
    const bank = realBank("en");
    const v = createWordValidator("en", bank);
    const e = bank.entries.find((x) => x.status === "curated_candidate" && x.category_id === "ANIMAL")!;
    const card = { letter: e.initial_letter, categoryId: e.category_id };
    expect(v.validate(card, "   ")).toEqual({ ok: false, code: "EMPTY_WORD" });
    expect(v.validate(card, "zzzz")).toEqual({ ok: false, code: "WRONG_LETTER" });
    expect(v.validate({ ...card, categoryId: "COLOR" }, e.word)).toEqual({ ok: false, code: "NOT_IN_CATEGORY" });
    expect(v.validate(card, `${e.word}s`)).toMatchObject({ ok: false }); // plural only if the bank itself lists it
    const rej = bank.entries.find((x) => x.status === "rejected_fragment")!;
    const accepted = bank.entries.some((x) => x.normalized === rej.normalized && x.category_id === rej.category_id && x.status !== "rejected_fragment");
    if (!accepted) expect(v.validate({ letter: rej.initial_letter, categoryId: rej.category_id }, rej.word)).toMatchObject({ ok: false });
  });

  it.each(LANGS)("%s: a full real match with a bot runs to a result using one shared validator", (lang) => {
    const clock = new FakeClock(0);
    const session = createOfflineMatch({ config: realConfig(), language: lang, vocabulary: realBank(lang), humanId: "p", seed: 7, clock });
    clock.t = 10 * 60_000;
    const s = session.advance();
    expect(s.phase).toBe("finished");
    for (const r of s.rounds) if (r.winnerId) expect(r.winnerId).toBe(OFFLINE_BOT_ID);
  });
});
