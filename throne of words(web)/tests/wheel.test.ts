import { describe, expect, it } from "vitest";
import raw from "../data/config/wheel.json";
import { InMemoryEconomyService } from "../src/shared/economy";
import { DAY_PLAN, parseWheelConfig, WheelService, type SpinMethod } from "../src/shared/wheel";
import { WordLockService } from "../src/shared/words/lock";
import { localWheelStore, localWordStore } from "../src/client/app/wheel-store";
import { segmentAt, shuffled, targetRotation } from "../src/client/ui/wheel-layout";
import { FakeClock } from "./helpers";

const cfg = parseWheelConfig(raw);
const DAY = new Date(2026, 11, 14, 12).getTime(), H = 3_600_000;
const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const make = () => {
  const st = memory(), eco = new InMemoryEconomyService({ p: { coins: 0, cups: 0 } }), t = { now: DAY, u: 0 };
  const clock = new FakeClock(DAY); clock.now = () => t.now;
  const words = new WordLockService(localWordStore(st), () => t.now);
  const build = () => new WheelService(cfg, localWheelStore(st), eco, words, "p", clock, () => t.u);
  return { st, eco, words, t, build, svc: build() };
};
/** Spins with method `m` landing on prize `id`, then claims it. */
const play = async (x: ReturnType<typeof make>, m: SpinMethod, id = "c100", yes = false) => {
  const list = m === "paid" ? cfg.paid : cfg.free;
  x.t.u = (Math.max(0, list.findIndex((p) => p.id === id)) + 0.5) / 8;
  const res = x.svc.spin(m, true);
  if (res.ok) await x.svc.claim(res.spin.id, yes);
  return res;
};

describe("Wheel prizes", () => {
  it("has exactly the eight prizes of each wheel", () => {
    const show = (l: typeof cfg.free) => l.map((p) => `${p.kind}:${"amount" in p ? p.amount : "hours" in p ? p.hours : ""}`);
    expect(show(cfg.free)).toEqual(["coins:100", "coins:300", "coins:500", "coins:700", "diamonds:1", "diamonds:2", "respin:", "pause:1"]);
    expect(show(cfg.paid)).toEqual(["coins:300", "coins:600", "coins:1000", "coins:2000", "diamonds:3", "diamonds:8", "pause:24", "clearAll:"]);
  });
  it("stops on the drawn segment in any shuffled order", () => {
    expect([...shuffled(cfg.free, Math.random)].map((p) => p.id).sort()).toEqual(cfg.free.map((p) => p.id).sort());
    for (let k = 0; k < 8; k++) expect(segmentAt(targetRotation(123, k, 5, 14))).toBe(k);
  });
});

describe("Daily limit", () => {
  it("is free, free, ad, paid, then nothing until the next day", async () => {
    const x = make();
    expect(x.svc.spin("ad", true)).toEqual({ ok: false, reason: "order" });
    await play(x, "free"); await play(x, "free");
    expect(x.svc.spin("ad")).toEqual({ ok: false, reason: "needs_ad" });
    await play(x, "ad");
    expect(x.svc.spin("paid")).toEqual({ ok: false, reason: "needs_payment" });
    await play(x, "paid");
    for (const m of DAY_PLAN) expect(x.svc.spin(m, true)).toEqual({ ok: false, reason: "limit" });
    expect(x.build().next()).toBeNull(); // reload or re-entry
    x.t.now = DAY - 48 * H; expect(x.svc.next()).toBeNull(); // clock turned back
    x.t.now = DAY + 24 * H; expect(x.svc.next()).toBe("free");
    expect((await x.eco.getBalance("p")).coins).toBe(600);
  });
  it("shows the same unclaimed prize again after a reload and pays it once", async () => {
    const x = make();
    const a = x.svc.spin("free"), b = x.build().spin("free");
    expect(b).toEqual(a);
    if (!a.ok) throw new Error("no spin");
    await x.svc.claim(a.spin.id); await x.build().claim(a.spin.id);
    expect((await x.eco.getBalance("p")).coins).toBe(100);
    expect(x.svc.left("free")).toBe(1);
  });
});

describe("Spin Again credit: waives the next spin's condition, never adds a spin", () => {
  const used = (x: ReturnType<typeof make>) => [x.svc.state().used, x.svc.state().credit];

  it("next free spin stays free and uses the credit", async () => {
    const x = make();
    await play(x, "free", "respin");
    expect(used(x)).toEqual([1, true]);
    expect(x.svc.spin("free").ok).toBe(true);
    expect(used(x)).toEqual([2, false]);
  });
  it("next ad spin needs no ad and is still the third spin of the day", async () => {
    const x = make();
    await play(x, "free"); await play(x, "free", "respin");
    expect(x.svc.spin("ad").ok).toBe(true); // no ad watched
    expect(used(x)).toEqual([3, false]);
    expect(x.svc.next()).toBe("paid");
  });
  it("next paid spin needs no payment and the day still ends at four", async () => {
    const x = make();
    await play(x, "free"); await play(x, "free"); await play(x, "ad", "respin");
    const res = x.svc.spin("paid"); // nothing paid
    expect(res.ok && res.spin.face).toBe("paid");
    if (res.ok) await x.svc.claim(res.spin.id);
    expect(used(x)).toEqual([4, false]);
    for (const m of DAY_PLAN) expect(x.svc.spin(m, true)).toEqual({ ok: false, reason: "limit" });
  });
  it("works only once", async () => {
    const x = make();
    await play(x, "free", "respin"); await play(x, "free");
    expect(x.svc.spin("ad")).toEqual({ ok: false, reason: "needs_ad" });
  });
  it("cannot be used again after a reload or re-entry", async () => {
    const x = make();
    await play(x, "free"); await play(x, "free", "respin");
    expect(x.build().state().credit).toBe(true); // kept until used
    x.t.u = 0; // this spin lands on coins, not on another Spin Again
    const res = x.build().spin("ad");
    expect(x.build().spin("ad")).toEqual(res); // same unclaimed spin, no new draw
    if (res.ok) await x.build().claim(res.spin.id);
    expect(x.build().state().credit).toBe(false);
    expect(x.build().spin("paid")).toEqual({ ok: false, reason: "needs_payment" });
  });
});

describe("Word clean-ups", () => {
  it("stops saving words for one hour", async () => {
    const x = make();
    await play(x, "free", "clean1h");
    expect(x.words.saveWord("apple", "en")).toBe(false);
    x.t.now += H + 1;
    expect(x.words.saveWord("apple", "en")).toBe(true);
  });
  it("stops saving for 24 hours, and a full clear needs a yes", async () => {
    for (const yes of [false, true]) {
      const x = make();
      x.words.saveWord("apple", "en");
      await play(x, "free"); await play(x, "free"); await play(x, "ad");
      await play(x, "paid", "cleanAll", yes);
      expect(x.words.list().length).toBe(yes ? 0 : 1);
    }
    const x = make();
    await play(x, "free"); await play(x, "free"); await play(x, "ad"); await play(x, "paid", "clean24h");
    expect(x.words.pausedUntil()).toBe(DAY + 24 * H);
  });
});
