import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import cfgJson from "../data/config/daily-rewards.json";
import { InMemoryEconomyService } from "../src/shared/economy";
import { calendarDay, DailyRewardsService, parseDailyRewardsConfig, type DailyRewardsState } from "../src/shared/dailyrewards";
import { DR_CARDS, prizeParts } from "../src/client/ui/daily-rewards-layout";
import { STRINGS } from "../src/client/ui/strings";
import { FakeClock } from "./helpers";

const path = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const read = (p: string) => readFileSync(path(p), "utf8");
const DAY = 24 * 60 * 60 * 1000;
const at = (y: number, m: number, d: number, h = 10) => new Date(y, m - 1, d, h).getTime();

function setup(start = at(2026, 12, 19)) {
  const config = parseDailyRewardsConfig(cfgJson);
  const clock = new FakeClock(start);
  const economy = new InMemoryEconomyService();
  let saved: DailyRewardsState | null = null;
  const store = { load: () => saved, save: (s: DailyRewardsState) => { saved = s; } };
  const make = () => new DailyRewardsService(config, store, economy, "p1", clock);
  return { config, clock, economy, store, make, service: make() };
}

/** Final owner-approved table. */
const TABLE = [[50, 0], [0, 1], [75, 0], [0, 1], [100, 0], [0, 2], [150, 3]];

describe("Daily Rewards table (final, owner-approved)", () => {
  it("has exactly the approved amounts for Day 1 to Day 7", () => {
    const c = parseDailyRewardsConfig(cfgJson);
    expect(c.days.map((d) => [d.coins, d.diamonds])).toEqual(TABLE);
  });
  it("Day 7 pays both coins and diamonds; every other day pays one kind", () => {
    const c = parseDailyRewardsConfig(cfgJson);
    expect(prizeParts(c.days[6]!)).toEqual([{ kind: "coins", n: 150 }, { kind: "diamonds", n: 3 }]);
    expect(prizeParts(c.days[0]!)).toEqual([{ kind: "coins", n: 50 }]);
    expect(prizeParts(c.days[1]!)).toEqual([{ kind: "diamonds", n: 1 }]);
  });
  it("rejects a table that is not exactly 7 days, has bad numbers or a day that pays nothing", () => {
    expect(() => parseDailyRewardsConfig({ days: cfgJson.days.slice(0, 6) })).toThrow();
    expect(() => parseDailyRewardsConfig({ days: cfgJson.days.map((d, i) => (i === 2 ? { coins: -1, diamonds: 0 } : d)) })).toThrow();
    expect(() => parseDailyRewardsConfig({ days: cfgJson.days.map((d, i) => (i === 2 ? { coins: 0, diamonds: 0 } : d)) })).toThrow();
    expect(() => parseDailyRewardsConfig({})).toThrow();
  });
});

describe("Daily Rewards claiming", () => {
  it("starts with Day 1 claimable and the rest locked", () => {
    const { service } = setup();
    const s = service.status();
    expect(s.canClaim).toBe(true);
    expect(s.nextDay).toBe(1);
    expect(s.days).toEqual(["today", "locked", "locked", "locked", "locked", "locked", "locked"]);
  });
  it("pays each day's reward into the central wallet, one day at a time, once per calendar day", async () => {
    const { service, clock, economy } = setup();
    let coins = 0, diamonds = 0;
    for (let i = 0; i < 7; i++) {
      const res = await service.claim();
      expect(res).toEqual({ ok: true, day: i + 1, coins: TABLE[i]![0], diamonds: TABLE[i]![1] });
      coins += TABLE[i]![0]!; diamonds += TABLE[i]![1]!;
      const b = await economy.getBalance("p1");
      expect([b.coins, b.diamonds]).toEqual([coins, diamonds]);
      // the same day: nothing more
      expect(await service.claim()).toEqual({ ok: false, reason: "not_ready" });
      expect(service.status().canClaim).toBe(false);
      expect(service.status().days.slice(0, i + 1).every((d) => d === "claimed")).toBe(true);
      clock.t += DAY;
    }
    expect([coins, diamonds]).toEqual([375, 7]);
  });
  it("Day 7 pays coins and diamonds together in ONE transaction", async () => {
    const { service, clock, economy } = setup();
    for (let i = 0; i < 6; i++) { await service.claim(); clock.t += DAY; }
    const before = await economy.getBalance("p1");
    await service.claim();
    const after = await economy.getBalance("p1");
    expect(after.coins - before.coins).toBe(150);
    expect(after.diamonds - before.diamonds).toBe(3);
  });
  it("becomes claimable again at the next calendar day, not 24 hours later", async () => {
    const { service, clock } = setup(at(2026, 12, 19, 23));
    await service.claim();
    clock.t = at(2026, 12, 19, 23) + 30 * 60_000; expect(service.status().canClaim).toBe(false); // 23:30 same day
    clock.t = at(2026, 12, 20, 0) + 5 * 60_000; expect(service.status().canClaim).toBe(true);     // 00:05 next day
    expect(service.status().nextDay).toBe(2);
  });
  it("after Day 7 a new week starts at Day 1 on the next day", async () => {
    const { service, clock } = setup();
    for (let i = 0; i < 7; i++) { await service.claim(); clock.t += DAY; }
    const s = service.status();
    expect(s.nextDay).toBe(1);
    expect(s.days).toEqual(["today", "locked", "locked", "locked", "locked", "locked", "locked"]);
    expect((await service.claim()).ok && true).toBe(true);
  });
  it("on the day Day 7 was claimed, the week stays fully claimed", async () => {
    const { service, clock } = setup();
    for (let i = 0; i < 6; i++) { await service.claim(); clock.t += DAY; }
    await service.claim();
    expect(service.status().days.every((d) => d === "claimed")).toBe(true);
    expect(service.status().canClaim).toBe(false);
    expect(await service.claim()).toEqual({ ok: false, reason: "not_ready" });
  });
  it("progress survives a reload (new service, same store)", async () => {
    const { service, make, clock } = setup();
    await service.claim(); clock.t += DAY; await service.claim();
    const again = make();
    expect(again.status().days.slice(0, 3)).toEqual(["claimed", "claimed", "locked"]); // same day: Day 3 waits
    clock.t += DAY;
    expect(again.status().days.slice(0, 3)).toEqual(["claimed", "claimed", "today"]);
    expect((await again.claim()).ok).toBe(true);
  });
  it("a clock set back can never claim twice", async () => {
    const { service, clock, economy } = setup();
    await service.claim();
    clock.t -= 3 * DAY;
    expect(service.status().canClaim).toBe(false);
    expect(await service.claim()).toEqual({ ok: false, reason: "not_ready" });
    expect((await economy.getBalance("p1")).coins).toBe(50);
  });
  it("an interrupted claim (wallet paid, progress not saved) is never paid twice", async () => {
    const { config, clock, economy } = setup();
    let saved: DailyRewardsState | null = null, fail = true;
    const store = { load: () => saved, save: (s: DailyRewardsState) => { if (!fail) saved = s; } };
    const svc = new DailyRewardsService(config, store, economy, "p1", clock);
    await svc.claim();                 // wallet paid, save lost (reload)
    fail = false;
    expect((await svc.claim()).ok).toBe(true); // same claim id -> duplicate, moves on without paying again
    expect((await economy.getBalance("p1")).coins).toBe(50);
    expect(svc.status().days[0]).toBe("claimed");
  });
  it("calendarDay is the player's local day", () => {
    expect(calendarDay(at(2026, 1, 5))).toBe("2026-01-05");
    expect(calendarDay(at(2026, 12, 31, 23))).toBe("2026-12-31");
  });
});

describe("Daily Rewards page", () => {
  it("is wired to the menu button, the central wallet and the approved art", () => {
    const menu = read("src/client/ui/menu.ts");
    expect(menu).toContain("dailyRewards: a.onDailyRewards");
    const app = read("src/client/app.ts");
    expect(app).toContain("new DailyRewardsService(dailyRewardsConfig, localDailyRewardsStore(localStorage), economy,");
    expect(read("src/client/ui/daily-rewards-screen.ts")).toContain("buildCounters(o.wallet");
    expect(existsSync(path("assets/reference/daily-rewards-reference.png"))).toBe(true);
    for (const f of ["daily-rewards-bg", "daily-rewards-bg-en", "daily-rewards-bg-fa"]) expect(existsSync(path(`public/assets/desktop/${f}.webp`))).toBe(true);
    for (const f of ["coins", "diamond", "lock", "check"]) expect(existsSync(path(`public/assets/daily/${f}.png`))).toBe(true);
  });
  it("draws seven cards in the same order and the layout of the reference", () => {
    expect(DR_CARDS).toHaveLength(7);
    for (let i = 1; i < 7; i++) expect(DR_CARDS[i]!.x0).toBeGreaterThan(DR_CARDS[i - 1]!.x1);
  });
  it("has every text in English and Persian", () => {
    for (const k of ["drDay", "drClaim", "drClaimed", "drLocked", "drComeBack", "drReady", "drDone", "drNotReady", "drLockedMsg", "drWalletFail", "drCoins", "drDiamonds"] as const) {
      expect(STRINGS.en[k]).toBeTruthy();
      expect(STRINGS.fa[k]).toBeTruthy();
    }
  });
});
