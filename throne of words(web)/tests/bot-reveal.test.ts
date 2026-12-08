import { describe, expect, it } from "vitest";
import { createOfflineMatch } from "../src/shared/offline";
import { FakeClock, tinyBank, tinyConfig } from "./helpers";

describe("bot answer reveal", () => {
  it("the next card starts after the reveal, with its full time", () => {
    const clock = new FakeClock();
    const config = tinyConfig({ bot: { answerChance: 1, minDelayMs: 1000, maxDelayMs: 1000 } });
    const session = createOfflineMatch({ config, language: "en", vocabulary: tinyBank(), humanId: "p1", seed: 7, clock });
    session.botRevealMs = 3500;
    clock.t = 1000;
    const s = session.advance();
    expect(s.round).toBe(2);
    expect(s.cardStartedAt).toBe(4500);
    expect(s.cardDeadline).toBe(4500 + config.cardTimeMs);
    clock.t = 5499;
    expect(session.advance().round).toBe(2);
    clock.t = 5500;
    expect(session.advance().round).toBe(3);
  });
});
