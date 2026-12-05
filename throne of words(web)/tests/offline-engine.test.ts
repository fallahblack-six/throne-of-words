import { describe, expect, it } from "vitest";
import { createOfflineMatch, parseOfflineConfig, OFFLINE_BOT_ID } from "../src/shared/offline";
import { FakeClock, realConfig, tinyAnswer, tinyBank, tinyConfig } from "./helpers";

const make = (over = {}, seed = 7) => {
  const clock = new FakeClock();
  const session = createOfflineMatch({ config: tinyConfig(over), language: "en", vocabulary: tinyBank(), humanId: "p1", seed, clock });
  return { clock, session };
};
const winRound = (s: ReturnType<typeof make>["session"]) => s.submitHumanWord(tinyAnswer(s.state.card.letter));

describe("config", () => {
  it("the shipped config file is valid", () => expect(realConfig().cardTimeMs).toBeGreaterThan(0));
  it("rejects invalid values", () => {
    expect(() => parseOfflineConfig({ ...realConfig(), cardsPerMatch: 0 })).toThrow();
    expect(() => parseOfflineConfig({ ...realConfig(), bot: { answerChance: 2, minDelayMs: 0, maxDelayMs: 1 } })).toThrow();
    expect(() => parseOfflineConfig(null)).toThrow();
  });
});

describe("rounds and scoring", () => {
  it("first correct word takes the card point; winning every card ends the match", () => {
    const { session } = make();
    for (let i = 0; i < 3; i++) expect(winRound(session).ok).toBe(true);
    const s = session.state;
    expect(s.phase).toBe("finished");
    expect(s.result).toMatchObject({ winnerPlayerId: "p1", reason: "completed", scores: { p1: 3, [OFFLINE_BOT_ID]: 0 } });
    expect(s.rounds).toHaveLength(3);
  });

  it("rejects wrong letter, wrong category, rejected-status words and empty input", () => {
    const { session } = make();
    const other = session.state.card.letter === "c" ? "dog" : "cat";
    const code = (w: string) => { const r = session.submitHumanWord(w); return r.ok ? "OK" : r.violation.code; };
    expect(code(other)).toBe("WRONG_LETTER");
    expect(code("   ")).toBe("EMPTY_WORD");
    expect(code(session.state.card.letter + "zzz")).toBe("NOT_IN_CATEGORY");
    expect(code("dolphin")).not.toBe("OK");
    expect(session.state.rounds).toHaveLength(0);
  });

  it("an expired card is skipped without a point and a new card starts", () => {
    const { session, clock } = make();
    clock.t = 10_000;
    const s = session.advance();
    expect(s.rounds[0]).toMatchObject({ winnerId: null, reason: "timeout" });
    expect(s.round).toBe(2);
    expect(s.cardStartedAt).toBe(10_000);
  });

  it("never deals the same card twice in a row", () => {
    const { session } = make({ cardsPerMatch: 20 });
    let prev = session.state.card.letter;
    for (let i = 0; i < 15; i++) {
      winRound(session);
      expect(session.state.card.letter).not.toBe(prev);
      prev = session.state.card.letter;
    }
  });
});

describe("tie-break and draw", () => {
  it("all timeouts: tie -> sudden death -> draw after the limit", () => {
    const { session, clock } = make();
    clock.t = 50_000; // 3 regular + 2 sudden-death cards, 10 s each
    const s = session.advance();
    expect(s.phase).toBe("finished");
    expect(s.result?.winnerPlayerId).toBeNull();
    expect(s.suddenDeath).toBe(true);
    expect(s.rounds).toHaveLength(5);
  });

  it("sudden death ends at the first scored card", () => {
    const { session, clock } = make();
    clock.t = 30_000; // three timeouts -> tied 0-0
    session.advance();
    expect(session.state.suddenDeath).toBe(true);
    expect(winRound(session).ok).toBe(true);
    expect(session.state.result?.winnerPlayerId).toBe("p1");
  });
});

describe("forfeit", () => {
  it("quitting is a loss for the player", () => {
    const { session } = make();
    expect(session.forfeit().ok).toBe(true);
    expect(session.state.result).toMatchObject({ winnerPlayerId: OFFLINE_BOT_ID, reason: "forfeit" });
    expect(session.submitHumanWord("cat").ok).toBe(false);
  });
});

describe("determinism", () => {
  it("same seed -> same cards; different seed -> different sequence", () => {
    const seq = (seed: number) => { const { session } = make({ cardsPerMatch: 10 }, seed); const out: string[] = [];
      while (session.state.phase === "playing") { out.push(session.state.card.letter); winRound(session); } return out.join(""); };
    expect(seq(1)).toBe(seq(1));
    expect(new Set([1, 1000, 123456, 987654321, 42424242, 700000000].map(seq)).size).toBeGreaterThan(1);
  });
});
