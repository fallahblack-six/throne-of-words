import { describe, expect, it } from "vitest";
import { HUMAN_ID, startOfflineGame } from "../src/client/app/offline-game";
import { LocalEconomyService } from "../src/client/app/local-economy";
import { settleOfflineMatch } from "../src/shared/economy";
import type { LanguageCode } from "../src/shared/vocabulary";
import { FakeClock, realBank, realConfig } from "./helpers";

const memStorage = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const cfg = realConfig();
const load = async (l: LanguageCode) => realBank(l);

describe("Offline entry from the UI layer", () => {
  it("charges the entry fee once and persists the balance", async () => {
    const storage = memStorage();
    const economy = new LocalEconomyService(storage, 500);
    const r = await startOfflineGame({ economy, config: cfg, language: "fa", loadVocabulary: load, clock: new FakeClock(), seed: 1 });
    expect(r).toMatchObject({ ok: true, balanceAfter: 500 - cfg.entryFee });
    expect((await new LocalEconomyService(storage, 500).getBalance()).coins).toBe(500 - cfg.entryFee);
  });

  it("refuses entry without enough coins and charges nothing", async () => {
    const economy = new LocalEconomyService(memStorage(), cfg.entryFee - 1);
    const r = await startOfflineGame({ economy, config: cfg, language: "en", loadVocabulary: load, clock: new FakeClock(), seed: 1 });
    expect(r).toEqual({ ok: false, reason: "insufficient_funds" });
    expect((await economy.getBalance()).coins).toBe(cfg.entryFee - 1);
  });

  it("a failed word-bank load costs no coins", async () => {
    const economy = new LocalEconomyService(memStorage(), 500);
    const r = await startOfflineGame({ economy, config: cfg, language: "fa", loadVocabulary: async () => { throw new Error("x"); }, clock: new FakeClock(), seed: 1 });
    expect(r).toEqual({ ok: false, reason: "load_failed" });
    expect((await economy.getBalance()).coins).toBe(500);
  });

  it("a complete match (win, loss or quit) adds no coins or cups", async () => {
    const economy = new LocalEconomyService(memStorage(), 500);
    const clock = new FakeClock(0);
    const r = await startOfflineGame({ economy, config: cfg, language: "en", loadVocabulary: load, clock, seed: 5 });
    if (!r.ok) throw new Error("start failed");
    const card = r.session.state.card;
    const bank = realBank("en");
    const word = bank.entries.find((e) => e.initial_letter === card.letter && e.category_id === card.categoryId)!.word;
    clock.t = 1000;
    r.session.submitHumanWord(word); // player answers first and wins card 1
    expect(r.session.state.scores[HUMAN_ID]).toBe(1);
    r.session.forfeit();
    expect(r.session.state.result?.reason).toBe("forfeit");
    expect(settleOfflineMatch()).toEqual({ coinsDelta: 0, cupsDelta: 0 });
    expect(await economy.getBalance()).toEqual({ coins: 500 - cfg.entryFee, cups: 0, diamonds: 0 });
  });
});
