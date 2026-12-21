import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import achievementsJson from "../data/config/achievements.json";
import { createAchievements } from "../src/client/app/achievements-setup";
import { localAchievementsStore } from "../src/client/app/achievements-store";
import { LocalEconomyService } from "../src/client/app/local-economy";
import { HUMAN_ID, startOfflineGame } from "../src/client/app/offline-game";
import { AchievementsService, parseAchievementsConfig, type AchievementView } from "../src/shared/achievements";
import { ACH_CARDS } from "../src/client/ui/achievements-layout";
import { ACH_EN, ACH_FA, achKey } from "../src/client/ui/achievements-strings";
import { FakeClock, realBank, realConfig } from "./helpers";

const config = parseAchievementsConfig(achievementsJson);
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const DAY = 86_400_000;
const credit = (w: LocalEconomyService, id: string, c: number, d = 0, u = 0, reason = "test") =>
  w.apply({ id, playerId: HUMAN_ID, coinsDelta: c, diamondsDelta: d, cupsDelta: u, reason, at: 1 });
function setup(coins = 0, start = 10 * DAY, storage = mem()) {
  const clock = new FakeClock(start);
  const wallet = new LocalEconomyService(storage, coins);
  const svc = createAchievements(wallet, HUMAN_ID, clock, storage);
  return { storage, clock, wallet, svc };
}
const view = (svc: AchievementsService, id: string): AchievementView => svc.status().find((v) => v.id === id)!;

describe("achievement table", () => {
  it("holds the 8 approved achievements with 4 tiers, targets and rewards exactly as specified", () => {
    const rows = config.achievements.map((a) => [a.id, a.metric, a.tiers.map((t) => t.target), a.tiers.map((t) => (t.coins || t.diamonds)), a.tiers[0]!.coins > 0 ? "coins" : "diamonds"]);
    expect(rows).toEqual([
      ["wordWarrior", "wins", [10, 50, 100, 500], [500, 1500, 3000, 10000], "coins"],
      ["wordMaster", "validWords", [100, 500, 1000, 5000], [1, 2, 5, 10], "diamonds"],
      ["rich", "coinsEarned", [1000, 5000, 20000, 100000], [500, 1500, 5000, 15000], "coins"],
      ["loyalPlayer", "loginDays", [3, 7, 30, 100], [500, 1500, 3000, 5000], "coins"],
      ["tournamentChampion", "cupsEarned", [5, 20, 50, 100], [1, 3, 5, 10], "diamonds"],
      ["diamondHunter", "diamondsEarned", [10, 50, 100, 500], [500, 1500, 3000, 10000], "coins"],
      ["competitor", "matchesPlayed", [10, 50, 100, 500], [500, 1500, 3000, 10000], "coins"],
      ["categoryExpert", "categories", [3, 5, 8, 10], [1, 2, 5, 10], "diamonds"],
    ]);
  });
  it("rejects a malformed table", () => {
    const bad = (mut: (c: any) => void) => { const c = JSON.parse(JSON.stringify(achievementsJson)); mut(c); return () => parseAchievementsConfig(c); };
    expect(bad((c) => (c.achievements[0].metric = "nope"))).toThrow();
    expect(bad((c) => c.achievements[0].tiers.pop())).toThrow();
    expect(bad((c) => (c.achievements[0].tiers[1].target = 5))).toThrow();
    expect(bad((c) => { c.achievements[0].tiers[0].coins = 0; })).toThrow();
    expect(bad((c) => (c.achievements[1].id = "wordWarrior"))).toThrow();
  });
});

describe("progress comes from real events", () => {
  it("starts at zero: nothing is pre-filled", () => {
    const { svc } = setup(1234);
    expect(svc.status().map((v) => [v.id, v.id === "loyalPlayer" ? 0 : v.progress, v.state])).toEqual(config.achievements.map((a) => [a.id, 0, "progress"]));
  });
  it("counts credited coins, diamonds and cups cumulatively; spending lowers nothing", async () => {
    const { svc, wallet } = setup(0);
    await credit(wallet, "a", 600, 4, 2);
    await credit(wallet, "b", -500, -3, -1, "spend");
    await credit(wallet, "c", 700, 0, 0);
    expect(wallet.snapshot()).toEqual({ coins: 800, diamonds: 1, cups: 1 });
    expect([view(svc, "rich").progress, view(svc, "diamondHunter").progress, view(svc, "tournamentChampion").progress]).toEqual([1300, 4, 2]);
  });
  it("a refused or repeated transaction is not counted", async () => {
    const { svc, wallet } = setup(0);
    await credit(wallet, "same", 100);
    await credit(wallet, "same", 100);
    await credit(wallet, "broke", -999);
    expect(view(svc, "rich").progress).toBe(100);
  });
  it("counts the starting wallet history once, and never twice after a reload", async () => {
    const storage = mem();
    const w1 = new LocalEconomyService(storage, 0);
    await credit(w1, "old", 300, 2);                   // earned before the feature existed
    const first = createAchievements(w1, HUMAN_ID, new FakeClock(DAY), storage);
    expect([view(first, "rich").progress, view(first, "diamondHunter").progress]).toEqual([300, 2]);
    const second = createAchievements(new LocalEconomyService(storage, 0), HUMAN_ID, new FakeClock(DAY), storage);
    expect(view(second, "rich").progress).toBe(300);
  });
  it("can leave chosen reasons out of the totals", async () => {
    const svc = new AchievementsService({ ...config, excludeReasonPrefixes: ["purchase:"] }, localAchievementsStore(mem()), new LocalEconomyService(mem(), 0), HUMAN_ID, new FakeClock());
    svc.onTransaction({ id: "1", playerId: HUMAN_ID, coinsDelta: 500, diamondsDelta: 0, cupsDelta: 0, reason: "purchase:x", at: 1 });
    svc.onTransaction({ id: "2", playerId: HUMAN_ID, coinsDelta: 50, diamondsDelta: 0, cupsDelta: 0, reason: "wheel", at: 1 });
    expect(view(svc, "rich").progress).toBe(50);
  });
  it("counts an entry once per calendar day; repeated entries and a clock set back add nothing", () => {
    const { svc, clock } = setup(0, 10 * DAY);
    expect(view(svc, "loyalPlayer").progress).toBe(1);
    svc.recordLogin(); svc.recordLogin();
    expect(view(svc, "loyalPlayer").progress).toBe(1);
    clock.t = 10 * DAY + 3_600_000; svc.recordLogin();
    expect(view(svc, "loyalPlayer").progress).toBe(1);
    clock.t = 11 * DAY; svc.recordLogin();
    expect(view(svc, "loyalPlayer").progress).toBe(2);
    clock.t = 5 * DAY; svc.recordLogin();
    clock.t = 11 * DAY + 1000; svc.recordLogin();
    expect(view(svc, "loyalPlayer").progress).toBe(2);
  });
});

describe("progress from real Offline matches", () => {
  const cfg = realConfig();
  const start = async (seed: number) => {
    const t = setup(1000);
    const clock = new FakeClock(0);
    const r = await startOfflineGame({ economy: t.wallet, config: cfg, language: "en", loadVocabulary: async (l) => realBank(l), clock, seed });
    if (!r.ok) throw new Error("start failed");
    r.session.observe((b, a) => t.svc.onMatchStep(b, a));
    return { ...t, clock, session: r.session, bank: realBank("en") };
  };
  it("a won match counts its win, match, valid words and categories; the entry fee is not an earning", async () => {
    const { svc, session, clock, bank } = await start(7);
    const cats = new Set<string>();
    for (let i = 0; session.state.phase === "playing" && i < 50; i++) {
      const c = session.state.card;
      const w = bank.entries.find((e) => e.initial_letter === c.letter && e.category_id === c.categoryId)!.word;
      clock.t += 1; cats.add(c.categoryId);
      session.submitHumanWord(w);
      clock.t += 100;
    }
    const st = svc.stats();
    expect(session.state.result!.winnerPlayerId).toBe(HUMAN_ID);
    expect([st.wins, st.matchesPlayed, st.validWords]).toEqual([1, 1, cfg.cardsPerMatch]);
    expect(st.categoryIds.length).toBe(cats.size);
    expect(view(svc, "rich").progress).toBe(0);
  });
  it("a rejected word counts nothing; quitting counts a played match but no win", async () => {
    const { svc, session, clock } = await start(3);
    clock.t = 5;
    expect(session.submitHumanWord("zzzzqq").ok).toBe(false);
    expect(svc.stats().validWords).toBe(0);
    session.forfeit();
    expect([svc.stats().matchesPlayed, svc.stats().wins]).toEqual([1, 0]);
    session.forfeit();
    expect(svc.stats().matchesPlayed).toBe(1);
  });
  it("a match lost on time counts as played, with no win and no words", async () => {
    const { svc, session, clock } = await start(11);
    clock.t = 10_000_000; session.advance();
    expect(session.state.phase).toBe("finished");
    expect([svc.stats().matchesPlayed, svc.stats().wins, svc.stats().validWords]).toEqual([1, 0, 0]);
  });
  it("a bot's word is never counted for the player", async () => {
    const { svc, session, clock } = await start(21);
    clock.t = 10_000_000; session.advance();
    expect(svc.stats().validWords).toBe(0);
  });
});

describe("receiving rewards", () => {
  it("is refused before the target is reached and pays nothing", async () => {
    const { svc, wallet } = setup(0);
    expect(await svc.claim("rich")).toEqual({ ok: false, reason: "not_ready" });
    expect(await svc.claim("nope")).toEqual({ ok: false, reason: "unknown" });
    expect(wallet.snapshot()).toEqual({ coins: 0, diamonds: 0, cups: 0 });
  });
  it("shows ready, pays through the wallet once and activates the next tier", async () => {
    const { svc, wallet } = setup(0);
    await credit(wallet, "x", 1000);
    expect(view(svc, "rich")).toMatchObject({ state: "ready", tierIndex: 0, target: 1000, coins: 500 });
    expect(await svc.claim("rich")).toMatchObject({ ok: true, tier: 1, coins: 500 });
    expect(wallet.snapshot().coins).toBe(1500);
    expect(await svc.claim("rich")).toEqual({ ok: false, reason: "not_ready" });
    expect(wallet.snapshot().coins).toBe(1500);
    expect(view(svc, "rich")).toMatchObject({ state: "progress", tierIndex: 1, target: 5000, coins: 1500, tiersClaimed: 1 });
  });
  it("pays diamonds for diamond achievements", async () => {
    const { svc, wallet } = setup(0);
    await credit(wallet, "x", 0, 10);
    await svc.claim("diamondHunter"); // coin reward
    await credit(wallet, "y", 0, 0, 5);
    expect(await svc.claim("tournamentChampion")).toMatchObject({ ok: true, diamonds: 1, coins: 0 });
    expect(wallet.snapshot()).toEqual({ coins: 500, diamonds: 11, cups: 5 });
  });
  it("lets several finished tiers be received one by one", async () => {
    const { svc, wallet } = setup(0);
    await credit(wallet, "x", 25_000);
    expect(view(svc, "rich")).toMatchObject({ state: "ready", tierIndex: 0 });
    await svc.claim("rich");
    expect(view(svc, "rich")).toMatchObject({ state: "ready", tierIndex: 1 });
    await svc.claim("rich");
    expect(view(svc, "rich")).toMatchObject({ state: "ready", tierIndex: 2, target: 20000 });
    await svc.claim("rich");
    expect(view(svc, "rich")).toMatchObject({ state: "progress", tierIndex: 3, target: 100000 });
  });
  it("shows a completed card after the 4th reward and pays nothing more", async () => {
    const { svc, wallet } = setup(0);
    await credit(wallet, "x", 500_000);
    for (let i = 0; i < 6; i++) await svc.claim("rich");
    expect(view(svc, "rich")).toMatchObject({ state: "completed", tiersClaimed: 4, target: 100000 });
    expect(await svc.claim("rich")).toEqual({ ok: false, reason: "all_received" });
    expect(wallet.snapshot().coins).toBe(500_000 + 500 + 1500 + 5000 + 15000);
  });
  it("two quick presses pay once", async () => {
    const { svc, wallet } = setup(0);
    await credit(wallet, "x", 1000);
    await Promise.all([svc.claim("rich"), svc.claim("rich")]);
    expect(wallet.snapshot().coins).toBe(1500);
  });
  it("the wallet shows the new balance to every screen watching it", async () => {
    const { svc, wallet } = setup(0);
    const seen: number[] = [];
    wallet.subscribe((b) => seen.push(b.coins));
    await credit(wallet, "x", 1000);
    await svc.claim("rich");
    expect(seen.at(-1)).toBe(1500);
  });
  it("keeps progress and received tiers after leaving and reloading", async () => {
    const a = setup(0);
    await credit(a.wallet, "x", 1000);
    await a.svc.claim("rich");
    const b = setup(0, 10 * DAY, a.storage);
    expect(b.wallet.snapshot().coins).toBe(1500);
    expect(view(b.svc, "rich")).toMatchObject({ tiersClaimed: 1, tierIndex: 1, progress: 1500 });
    expect(await b.svc.claim("rich")).toEqual({ ok: false, reason: "not_ready" });
    expect(b.wallet.snapshot().coins).toBe(1500);
  });
  it("a reload that cut the save short cannot pay a tier twice", async () => {
    const a = setup(0);
    await credit(a.wallet, "x", 1000);
    await credit(a.wallet, "achievement:rich:1", 500, 0, 0, "achievement:rich:tier-1"); // paid, but "received" never saved
    const store = localAchievementsStore(a.storage);
    store.save({ ...store.load()!, claimed: {} });
    const b = setup(0, 10 * DAY, a.storage);
    const before = b.wallet.snapshot().coins;
    expect(await b.svc.claim("rich")).toMatchObject({ ok: true, tier: 1, coins: 0 });
    expect(b.wallet.snapshot().coins).toBe(before);
    expect(view(b.svc, "rich").tiersClaimed).toBe(1);
  });
  it("paying a reward adds to the earned totals without losing progress made meanwhile", async () => {
    const { svc, wallet } = setup(0);
    await credit(wallet, "x", 1000);
    await svc.claim("rich");
    expect(view(svc, "rich").progress).toBe(1500);
  });
});

describe("the Achievements page", () => {
  it("has 8 cards in 2 rows of 4, inside the art, none overlapping", () => {
    expect(ACH_CARDS).toHaveLength(8);
    for (const c of ACH_CARDS) for (const r of [c.frame, c.name, c.desc, c.progress, c.bar, c.reward, c.button]) {
      expect(r.x0).toBeGreaterThanOrEqual(0); expect(r.x1).toBeLessThanOrEqual(1672); expect(r.y0).toBeGreaterThanOrEqual(0); expect(r.y1).toBeLessThanOrEqual(941);
    }
    expect(new Set(ACH_CARDS.map((c) => c.frame.y0)).size).toBe(2);
    expect(new Set(ACH_CARDS.map((c) => c.frame.x0)).size).toBe(4);
    for (const c of ACH_CARDS) {
      const bands = [c.name, c.desc, c.progress, c.bar, c.reward, c.button];
      bands.slice(1).forEach((b, i) => expect(b.y0).toBeGreaterThanOrEqual(bands[i]!.y1 - 1));
      for (const b of bands) { expect(b.x0).toBeGreaterThan(c.frame.x0); expect(b.x1).toBeLessThan(c.frame.x1); expect(b.y1).toBeLessThan(c.frame.y1); }
    }
  });
  it("has Persian and English text for every name, description and state", () => {
    expect(Object.keys(ACH_FA).sort()).toEqual(Object.keys(ACH_EN).sort());
    for (const a of config.achievements) for (const p of ["achName", "achDesc"] as const) {
      const k = achKey(a.id, p) as keyof typeof ACH_EN;
      expect(ACH_EN[k], k).toBeTruthy(); expect(ACH_FA[k], k).toBeTruthy();
    }
  });
  it("is opened by the menu's Achievements button and has no left side menu, no demo values", () => {
    const menu = readFileSync(new URL("../src/client/ui/menu.ts", import.meta.url), "utf8");
    expect(menu).toContain("achievements: a.onAchievements");
    const screen = readFileSync(new URL("../src/client/ui/achievements-screen.ts", import.meta.url), "utf8");
    expect(screen).toContain("service.status()");
    expect(screen).not.toMatch(/side-menu|sidebar/i);
    expect(screen).toContain("service.claim(");
  });
});
