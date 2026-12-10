import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { InMemoryEconomyService } from "../src/shared/economy";
import { dayOf, parseWheelConfig, pickWeighted, WheelService, type WheelState } from "../src/shared/wheel";
import { localWheelStore } from "../src/client/app/wheel-store";
import { LocalEconomyService } from "../src/client/app/local-economy";
import { segmentAt, targetRotation } from "../src/client/ui/wheel-layout";
import { STRINGS } from "../src/client/ui/strings";
import { FakeClock } from "./helpers";

const raw = JSON.parse(readFileSync(new URL("../data/config/wheel.json", import.meta.url), "utf8"));
const cfg = parseWheelConfig(raw);
const memory = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const DAY = new Date(2026, 11, 10, 12).getTime();
const make = (rand: number[] = [], clock = new FakeClock(DAY), st = memory(), eco = new InMemoryEconomyService({ p: { coins: 0, cups: 3 } })) => {
  let i = 0;
  return { st, eco, clock, svc: new WheelService(cfg, localWheelStore(st), eco, "p", clock, () => rand[i++ % Math.max(1, rand.length)] ?? 0) };
};
/** u that picks entry `k` of a chance list. */
const uFor = (list: readonly { chance: number }[], k: number) => (list.slice(0, k).reduce((a, x) => a + x.chance, 0) + 0.5) / 100;

describe("Wheel config", () => {
  it("matches the approved art: 6 segments in order and the 6 chest prizes", () => {
    expect(cfg.segments.map((s) => `${s.kind}:${s.amount}`)).toEqual(["coins:500", "diamonds:200", "chest:0", "coins:1000", "diamonds:500", "coins:100"]);
    expect(cfg.chest.map((p) => `${p.kind}:${p.amount}`)).toEqual(["coins:250", "coins:500", "coins:1000", "diamonds:50", "diamonds:100", "diamonds:200"]);
    expect(cfg.freeSpinsPerDay).toBe(3);
  });
  it("rejects chances that do not sum to exactly 100", () => {
    expect(() => parseWheelConfig({ ...raw, chest: raw.chest.map((p: { chance: number }, i: number) => ({ ...p, chance: i ? p.chance : p.chance + 1 })) })).toThrow(/100/);
    expect(() => parseWheelConfig({ ...raw, segments: raw.segments.slice(1) })).toThrow();
  });
  it("weighted pick covers every entry and never picks a 0% entry", () => {
    for (let k = 0; k < 6; k++) expect(pickWeighted(cfg.segments, uFor(cfg.segments, k))).toBe(k);
    expect(pickWeighted([{ chance: 0 }, { chance: 100 }], 0)).toBe(1);
  });
});

describe("Wheel spins and the ONE wallet", () => {
  it("every one of the 6 segments pays the right prize into the main wallet, once", async () => {
    for (let k = 0; k < 6; k++) {
      const { svc, eco } = make([uFor(cfg.segments, k), uFor(cfg.chest, 5)]);
      const r = svc.spin();
      expect(r.ok && r.spin.segment).toBe(k);
      if (!r.ok) return;
      const exp = k === 2 ? cfg.chest[5]! : cfg.segments[k]!;
      expect(r.spin.prize.amount).toBe(exp.amount);
      expect((await svc.claim(r.spin.id)).ok).toBe(true);
      expect((await svc.claim(r.spin.id)).ok).toBe(false); // double claim pays nothing
      const b = await eco.getBalance("p");
      expect(b).toEqual({ coins: exp.kind === "coins" ? exp.amount : 0, diamonds: exp.kind === "diamonds" ? exp.amount : 0, cups: 3 });
    }
  });
  it("Lucky Chest always holds one of the 6 defined prizes", () => {
    for (let k = 0; k < 6; k++) {
      const r = make([uFor(cfg.segments, 2), uFor(cfg.chest, k)]).svc.spin();
      expect(r.ok && r.spin.fromChest && r.spin.prize.id).toBe(cfg.chest[k]!.id);
    }
  });
  it("3 free spins per day, an unclaimed spin is resumed (not re-drawn), new day refills", async () => {
    const { svc, clock, st } = make([0.99, 0.1, 0.5]);
    const a = svc.spin();
    expect(svc.spin()).toEqual({ ...a, resumed: true });
    expect(svc.freeLeft()).toBe(2);
    for (let i = 0; i < 2; i++) { await svc.claim((svc.spin() as { spin: { id: string } }).spin.id); }
    await svc.claim((a as { spin: { id: string } }).spin.id);
    const again = svc.spin();
    if (again.ok) await svc.claim(again.spin.id);
    expect(svc.freeLeft()).toBe(0);
    expect(svc.spin()).toEqual({ ok: false, reason: "no_spins" });
    // refresh: a new service on the same storage keeps the counter
    expect(make([], clock, st).svc.freeLeft()).toBe(0);
    clock.t += 24 * 3600 * 1000;
    expect(svc.freeLeft()).toBe(3);
    expect((JSON.parse(st.m.get("tow.wheel.v1")!) as WheelState).day).toBe(dayOf(clock.t));
  });
  it("the browser wallet keeps diamonds and old wallets get 0 diamonds", async () => {
    const st = memory();
    st.setItem("tow.wallet.v1", JSON.stringify({ coins: 40, cups: 1 }));
    const eco = new LocalEconomyService(st, 500);
    expect(await eco.getBalance()).toEqual({ coins: 40, cups: 1, diamonds: 0 });
    const { svc } = make([uFor(cfg.segments, 1)], new FakeClock(DAY), memory(), eco as never);
    const r = svc.spin();
    if (r.ok) await svc.claim(r.spin.id);
    expect(await new LocalEconomyService(st, 500).getBalance()).toEqual({ coins: 40, cups: 1, diamonds: 200 });
  });
});

describe("Wheel animation and screen", () => {
  it("the disc always stops with the drawn segment under the pointer", () => {
    for (let k = 0; k < 6; k++) for (const j of [-20, 0, 19]) for (const from of [0, 137, 1500]) {
      const r = targetRotation(from, k, 4, j);
      expect(segmentAt(r)).toBe(k);
      expect(r - from).toBeGreaterThanOrEqual(4 * 360 - 20);
    }
  });
  it("art asset exists and texts exist in Persian and English", () => {
    expect(existsSync(fileURLToPath(new URL("../public/assets/desktop/wheel-bg-v2.webp", import.meta.url)))).toBe(true);
    for (const k of ["wheel", "spinNow", "chestWon", "collect", "freeToday"] as const) { expect(STRINGS.fa[k]).toBeTruthy(); expect(STRINGS.en[k]).toBeTruthy(); }
  });
});
