import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import coinPacks from "../data/config/coin-packs.json";
import diamondPacks from "../data/config/diamond-packs.json";
import offlineJson from "../data/config/offline.json";
import wheelJson from "../data/config/wheel.json";
import { LocalEconomyService } from "../src/client/app/local-economy";
import { HUMAN_ID, startOfflineGame } from "../src/client/app/offline-game";
import { localWheelStore, localWordStore } from "../src/client/app/wheel-store";
import { creditPurchase } from "../src/shared/economy";
import { parseOfflineConfig } from "../src/shared/offline";
import type { VocabFile } from "../src/shared/vocabulary";
import { parseWheelConfig, WheelService } from "../src/shared/wheel";
import { WordLockService } from "../src/shared/words/lock";
import { FakeClock } from "./helpers";

const cfg = parseWheelConfig(wheelJson);
const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const clock = new FakeClock(5);
const wheel = (st: ReturnType<typeof memory>, w: LocalEconomyService, prizeIndex: number) =>
  new WheelService(cfg, localWheelStore(st), w, new WordLockService(localWordStore(st), () => 5), HUMAN_ID, clock, () => (prizeIndex + 0.5) / 8);

describe("wheel and wallet", () => {
  it("adds every coin and diamond prize as soon as it settles, once, also after a reload", async () => {
    for (const face of ["free", "paid"] as const) for (const [i, p] of cfg[face].entries()) {
      const st = memory(), w = new LocalEconomyService(st, 0), svc = wheel(st, w, i);
      if (face === "paid") { await w.apply({ id: "none", playerId: HUMAN_ID, coinsDelta: 0, diamondsDelta: 0, cupsDelta: 0, reason: "t", at: 1 });
        for (const m of ["free", "free", "ad"] as const) { const r = wheel(st, w, 7).spin(m, true); if (r.ok) await svc.claim(r.spin.id); } }
      const before = w.snapshot();
      expect(svc.spin(face === "paid" ? "paid" : "free", true).ok).toBe(true);
      await svc.settle(); await wheel(st, w, i).settle();
      const after = new LocalEconomyService(st, 0).snapshot();
      expect(after.coins - before.coins).toBe(p.kind === "coins" ? p.amount : 0);
      expect(after.diamonds - before.diamonds).toBe(p.kind === "diamonds" ? p.amount : 0);
      expect(after.cups).toBe(before.cups);
    }
  });
  it("stores the full clean-up without touching the wallet", async () => {
    const st = memory(), w = new LocalEconomyService(st, 0);
    for (const m of ["free", "free", "ad"] as const) { const s = wheel(st, w, 0), r = s.spin(m, true); if (r.ok) await s.claim(r.spin.id); }
    const s = wheel(st, w, 7);
    s.spin("paid", true); await s.settle();
    expect(s.state().pending).toBeNull();
    expect(new WordLockService(localWordStore(st), () => 5).stock("all")).toBe(1);
  });
  it("never takes wallet money for a spin, and refuses the unpaid paid spin", async () => {
    const st = memory(), w = new LocalEconomyService(st, 250);
    for (const m of ["free", "free", "ad"] as const) { const s = wheel(st, w, 7), r = s.spin(m, true); if (r.ok) await s.claim(r.spin.id); }
    expect(wheel(st, w, 0).spin("paid")).toEqual({ ok: false, reason: "needs_payment" });
    expect(w.snapshot()).toEqual({ coins: 250, diamonds: 0, cups: 0 });
  });
});

describe("shop and wallet", () => {
  const packs = [...coinPacks.packs, ...diamondPacks.packs];
  it("credits each pack once per verified receipt and survives a reload", async () => {
    const st = memory(), w = new LocalEconomyService(st, 0);
    for (const p of packs) expect((await creditPurchase(w, "p", packs, { receiptId: p.id, packId: p.id, verified: true }, clock)).ok).toBe(true);
    const again = new LocalEconomyService(st, 0);
    expect(await creditPurchase(again, "p", packs, { receiptId: packs[0]!.id, packId: packs[0]!.id, verified: true }, clock)).toEqual({ ok: false, reason: "duplicate" });
    expect(again.snapshot()).toEqual({ coins: 2_070_000, diamonds: 23_700, cups: 0 });
  });
  it("changes nothing without a verified receipt", async () => {
    const w = new LocalEconomyService(memory(), 9);
    await creditPurchase(w, "p", packs, { receiptId: "x", packId: "coins-10000", verified: false }, clock);
    await creditPurchase(w, "p", packs, { receiptId: "y", packId: "unknown", verified: true }, clock);
    expect(w.snapshot()).toEqual({ coins: 9, diamonds: 0, cups: 0 });
  });
});

describe("offline entry fee", () => {
  const config = parseOfflineConfig(offlineJson);
  const start = (w: LocalEconomyService, vocabulary: unknown) => startOfflineGame({ economy: w, config, language: "en",
    loadVocabulary: async () => vocabulary as VocabFile, clock, seed: 1 });
  it("charges nothing when the match cannot be built", async () => {
    const w = new LocalEconomyService(memory(), 500);
    expect(await start(w, {})).toEqual({ ok: false, reason: "load_failed" });
    expect(w.snapshot().coins).toBe(500);
  });
});

describe("one wallet", () => {
  const root = fileURLToPath(new URL("../src", import.meta.url));
  const files = (readdirSync(root, { recursive: true }) as string[]).filter((f) => f.endsWith(".ts")).map((f) => f.replace(/\\/g, "/"));
  const having = (re: RegExp) => files.filter((f) => re.test(readFileSync(`${root}/${f}`, "utf8"))).sort();
  it("is stored by one file and changed only by the known economy paths", () => {
    expect(having(/tow\.wallet/)).toEqual(["client/app/local-economy.ts"]);
    expect(having(/economy\.apply\(/)).toEqual(["shared/achievements/service.ts", "shared/dailyrewards/service.ts", "shared/economy/offline-entry.ts", "shared/economy/purchase.ts", "shared/freecoins/service.ts", "shared/player/avatar-shop.ts", "shared/wheel/service.ts"]);
  });
  it("opens Daily Rewards and Free Coins; missions and the other buttons are not active", () => {
    expect(readFileSync(`${root}/client/ui/menu.ts`, "utf8")).toContain("{ language: a.onToggleLanguage, settings: () => a.onSettings(), wheel: a.onWheel, freeCoins: a.onFreeCoins, dailyRewards: a.onDailyRewards, achievements: a.onAchievements, leaderboard: a.onLeaderboard, shop: a.onShop, vip: a.onVip }");
  });
});
