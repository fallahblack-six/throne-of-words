import { describe, expect, it } from "vitest";
import { createOfflineMatch, OFFLINE_BOT_ID, buildCardPool, createWordValidator } from "../src/shared/offline";
import type { LanguageCode } from "../src/shared/vocabulary";
import { FakeClock, realBank, realConfig, tinyAnswer, tinyBank, tinyConfig } from "./helpers";

const botCfg = (over = {}) => tinyConfig({ bot: { answerChance: 1, minDelayMs: 5000, maxDelayMs: 5000 }, ...over });
const make = (cfg = botCfg()) => {
  const clock = new FakeClock();
  return { clock, session: createOfflineMatch({ config: cfg, language: "en", vocabulary: tinyBank(), humanId: "p1", seed: 3, clock }) };
};

describe("bot participant", () => {
  it("answers on its own and wins every card when the player is silent", () => {
    const { session, clock } = make();
    clock.t = 15_000; // 3 cards x 5 s
    const s = session.advance();
    expect(s.result).toMatchObject({ winnerPlayerId: OFFLINE_BOT_ID, scores: { p1: 0, [OFFLINE_BOT_ID]: 3 } });
    expect(s.rounds.every((r) => r.winnerId === OFFLINE_BOT_ID && r.word)).toBe(true);
  });

  it("the player wins a card by answering before the bot", () => {
    const { session, clock } = make();
    clock.t = 2000;
    expect(session.submitHumanWord(tinyAnswer(session.state.card.letter)).ok).toBe(true);
    expect(session.state.rounds[0]?.winnerId).toBe("p1");
  });

  it("a player answer that arrives after the bot's is rejected as stale", () => {
    const { session, clock } = make();
    const round = session.state.round;
    clock.t = 6000; // bot answered at 5000
    const r = session.submitHumanWord(tinyAnswer("c"), round);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.violation.code).toBe("STALE_CARD");
    expect(session.state.rounds[0]?.winnerId).toBe(OFFLINE_BOT_ID);
  });

  it("the bot may stay silent (answerChance 0)", () => {
    const { session, clock } = make(tinyConfig());
    clock.t = 9000;
    expect(session.advance().rounds).toHaveLength(0);
  });

  it("result does not depend on how often the host polls", () => {
    const jump = make(); jump.clock.t = 40_000; jump.session.advance();
    const step = make(); for (let t = 500; t <= 40_000; t += 500) { step.clock.t = t; step.session.advance(); }
    expect(JSON.stringify(step.session.state)).toBe(JSON.stringify(jump.session.state));
  });
});

describe.each(["fa", "en"] as const)("real %s bank", (lang: LanguageCode) => {
  const bank = realBank(lang);
  const cfg = realConfig();

  it("builds cards, and every bot word is accepted by the validator", () => {
    const pool = buildCardPool(bank, { level: cfg.cardLevel, minWordsPerCard: cfg.minWordsPerCard });
    const validator = createWordValidator(lang, bank);
    expect(pool.cards.length).toBeGreaterThan(50);
    for (const card of pool.cards) {
      expect(pool.wordsFor(card).length).toBeGreaterThanOrEqual(cfg.minWordsPerCard);
      for (const w of pool.wordsFor(card)) expect(validator.validate(card, w).ok).toBe(true);
    }
  });

  it("plays full matches against the bot with the shipped config", () => {
    const pool = buildCardPool(bank, { level: cfg.cardLevel, minWordsPerCard: cfg.minWordsPerCard });
    const clock = new FakeClock();
    const session = createOfflineMatch({ config: { ...cfg, bot: { ...cfg.bot, answerChance: 1 } }, language: lang, vocabulary: bank, humanId: "p1", seed: 11, clock });
    const human = createOfflineMatch({ config: cfg, language: lang, vocabulary: bank, humanId: "p1", seed: 12, clock });
    while (human.state.phase === "playing") {
      expect(human.submitHumanWord(pool.wordsFor(human.state.card)[0]!).ok).toBe(true);
    }
    expect(human.state.result?.winnerPlayerId).toBe("p1");
    clock.t = 10 * 60_000;
    expect(session.advance().phase).toBe("finished");
  });

  it("supports subcategory-level cards (52 subcategories preserved)", () => {
    const pool = buildCardPool(bank, { level: "subcategory", minWordsPerCard: 1 });
    expect(new Set(pool.cards.map((c) => `${c.categoryId}.${c.subcategoryId}`)).size).toBe(52);
  });
});
