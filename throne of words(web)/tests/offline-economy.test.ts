import { describe, expect, it } from "vitest";
import { chargeOfflineEntry, InMemoryEconomyService, settleOfflineMatch } from "../src/shared/economy";
import { createOfflineMatch } from "../src/shared/offline";
import { FakeClock, tinyAnswer, tinyBank, tinyConfig } from "./helpers";

describe("Offline economy (separate from the engine)", () => {
  it("entry fee is deducted from the balance", async () => {
    const eco = new InMemoryEconomyService({ p1: { coins: 500, cups: 7 } });
    const r = await chargeOfflineEntry(eco, "p1", 100, new FakeClock(5));
    expect(r).toEqual({ ok: true, balanceAfter: 400 });
    expect(await eco.getBalance("p1")).toEqual({ coins: 400, cups: 7, diamonds: 0 });
    expect(eco.ledger[0]).toMatchObject({ coinsDelta: -100, reason: "offline_entry_fee" });
  });

  it("refuses entry without enough coins and never overdraws", async () => {
    const eco = new InMemoryEconomyService({ p1: { coins: 50, cups: 0 } });
    expect(await chargeOfflineEntry(eco, "p1", 100, new FakeClock())).toEqual({ ok: false, reason: "insufficient_funds" });
    expect((await eco.getBalance("p1")).coins).toBe(50);
    await expect(chargeOfflineEntry(eco, "p1", 0, new FakeClock())).rejects.toThrow();
  });

  it("settlement gives no coins and no cups", () => {
    expect(settleOfflineMatch()).toEqual({ coinsDelta: 0, cupsDelta: 0 });
  });

  it("full flow: win vs bot -> only the fee was spent; quit -> no cups lost", async () => {
    const cfg = tinyConfig();
    for (const quit of [false, true]) {
      const eco = new InMemoryEconomyService({ p1: { coins: 500, cups: 10 } });
      const clock = new FakeClock();
      await chargeOfflineEntry(eco, "p1", cfg.entryFee, clock);
      const s = createOfflineMatch({ config: cfg, language: "en", vocabulary: tinyBank(), humanId: "p1", seed: 1, clock });
      if (quit) s.forfeit();
      else while (s.state.phase === "playing") s.submitHumanWord(tinyAnswer(s.state.card.letter));
      const d = settleOfflineMatch();
      await eco.apply({ id: "settle", playerId: "p1", coinsDelta: d.coinsDelta, diamondsDelta: 0, cupsDelta: d.cupsDelta, reason: "offline_settlement", at: 1 });
      expect(await eco.getBalance("p1")).toEqual({ coins: 500 - cfg.entryFee, cups: 10, diamonds: 0 });
    }
  });
});
