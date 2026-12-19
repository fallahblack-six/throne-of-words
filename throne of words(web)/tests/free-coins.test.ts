import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import cfgJson from "../data/config/free-coins.json";
import { InMemoryEconomyService } from "../src/shared/economy";
import { FreeCoinsService, parseFreeCoinsConfig, type FreeCoinsState } from "../src/shared/freecoins";
import { clockText } from "../src/client/ui/free-coins-layout";
import { STRINGS } from "../src/client/ui/strings";
import { FakeClock } from "./helpers";

const path = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const read = (p: string) => readFileSync(path(p), "utf8");
const MIN = 60_000;

function setup(over: Record<string, unknown> = {}) {
  const config = parseFreeCoinsConfig({ ...cfgJson, adCoins: 3, ...over });
  const clock = new FakeClock(1_000_000);
  const economy = new InMemoryEconomyService();
  let saved: FreeCoinsState | null = null;
  const store = { load: () => saved, save: (s: FreeCoinsState) => { saved = s; } };
  const make = () => new FreeCoinsService(config, store, economy, "p1", clock);
  return { config, clock, economy, store, make, service: make() };
}

describe("Free Coins rules", () => {
  it("config: 30 minutes, 2 ads, 50 free coins, ad amount NOT set", () => {
    const c = parseFreeCoinsConfig(cfgJson);
    expect(c.claimCoins).toBe(50);
    expect(c.cooldownMs).toBe(30 * MIN);
    expect(c.maxAds).toBe(2);
    expect(c.adCoins).toBeNull();
    expect(() => parseFreeCoinsConfig({ ...cfgJson, cooldownMinutes: 0 })).toThrow();
  });
  it("claims without an ad, then waits 30 minutes", async () => {
    const { service, clock, economy } = setup();
    expect(service.status().canClaim).toBe(true);
    const before = (await economy.getBalance("p1")).coins;
    expect((await service.claim()).ok).toBe(true);
    expect((await economy.getBalance("p1")).coins).toBe(before + 50);
    expect(service.status().remainingMs).toBe(30 * MIN);
    expect(await service.claim()).toEqual({ ok: false, reason: "not_ready" });
    clock.t += 30 * MIN - 1; expect(service.status().canClaim).toBe(false);
    clock.t += 1; expect(service.status().canClaim).toBe(true);
    expect((await service.claim()).ok).toBe(true);
  });
  it("refuses to claim when the amount is not set (null)", async () => {
    const { service, economy } = setup({ claimCoins: null });
    expect(await service.claim()).toEqual({ ok: false, reason: "not_configured" });
    expect((await economy.getBalance("p1")).coins).toBe(0);
  });
  it("ads: only after the claim, at most 2, then off until the next turn", async () => {
    const { service, clock } = setup();
    expect(service.status().adsEnabled).toBe(false);
    expect(await service.rewardAd()).toEqual({ ok: false, reason: "claim_first" });
    await service.claim();
    expect(service.status()).toMatchObject({ adsEnabled: true, adsLeft: 2 });
    expect((await service.rewardAd()).ok).toBe(true);
    expect(service.status().adsLeft).toBe(1);
    expect((await service.rewardAd()).ok).toBe(true);
    expect(service.status()).toMatchObject({ adsEnabled: false, adsLeft: 0 });
    expect(await service.rewardAd()).toEqual({ ok: false, reason: "no_ads_left" });
    clock.t += 30 * MIN;
    expect(service.status()).toMatchObject({ canClaim: true, adsEnabled: false });
    await service.claim();
    expect(service.status()).toMatchObject({ adsEnabled: true, adsLeft: 2 });
  });
  it("ad reward is not invented: with no amount set nothing is paid or used up", async () => {
    const { service, economy } = setup({ adCoins: null });
    await service.claim();
    expect(await service.rewardAd()).toEqual({ ok: false, reason: "not_configured" });
    expect(service.status().adsLeft).toBe(2);
    expect((await economy.getBalance("p1")).coins).toBe(50);
  });
  it("survives a reload: a new service on the same storage keeps time and ads", async () => {
    const { make, service, clock } = setup();
    await service.claim(); await service.rewardAd();
    clock.t += 10 * MIN;
    const again = make();
    expect(again.status()).toMatchObject({ canClaim: false, remainingMs: 20 * MIN, adsLeft: 1 });
  });
  it("never pays the same claim twice (interrupted save)", async () => {
    const { make, store, economy } = setup();
    await make().claim();
    store.save({ lastClaimAt: null, adsUsed: 0 }); // the save was lost, the wallet kept the coin
    const res = await make().claim();
    expect(res.ok).toBe(true);
    expect((await economy.getBalance("p1")).coins).toBe(50);
  });
  it("a clock set backwards cannot lengthen the wait", async () => {
    const { service, clock } = setup();
    await service.claim(); clock.t -= 5 * 60 * MIN;
    expect(service.status().remainingMs).toBe(30 * MIN);
  });
});

describe("Free Coins page", () => {
  it("formats the countdown in both languages", () => {
    expect(clockText(30 * MIN, "en")).toBe("00:30:00");
    expect(clockText(30 * MIN, "fa")).toBe("۰۰:۳۰:۰۰");
    expect(clockText(0, "en")).toBe("00:00:00");
  });
  it("has texts in both languages and both art variants", () => {
    for (const k of ["fcClaim", "fcWatch", "fcAdsLeft", "fcAdsOff", "fcGetOne", "fcMinutes"] as const) { expect(STRINGS.fa[k]).toBeTruthy(); expect(STRINGS.en[k]).toBeTruthy(); }
    for (const f of ["free-coins-bg-en", "free-coins-bg-fa"]) expect(existsSync(path(`public/assets/desktop/${f}.webp`))).toBe(true);
  });
  it("has exactly two buttons in the panel, wallet-only coins, no fake ads", () => {
    const src = read("src/client/ui/free-coins-screen.ts");
    expect(src.match(/data-fc": "(claim|watch)"/g)).toHaveLength(2);
    expect(src).not.toMatch(/\.apply\(|localStorage|setTimeout\(.*rewardAd|testAd/);
    expect(read("src/client/app.ts")).toContain("ads: NO_AD_PROVIDER");
    expect(read("src/shared/freecoins/ads.ts")).toContain("available: false");
  });
  it("opens from the main menu Free Coins button and goes back to it", () => {
    expect(read("src/client/ui/menu.ts")).toContain("freeCoins: a.onFreeCoins");
    expect(read("src/client/app.ts")).toMatch(/onFreeCoins: freeCoins/);
    expect(read("src/client/app.ts")).toMatch(/buildFreeCoinsScreen\([\s\S]*?onBack: menu/);
  });
});
