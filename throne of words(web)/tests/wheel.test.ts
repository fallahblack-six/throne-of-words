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

describe("Spin Again", () => {
  it("gives one extra free spin of the same wheel, after a free spin", async () => {
    const x = make();
    await play(x, "free", "respin");
    expect([x.svc.next(), x.svc.left("free")]).toEqual(["free", 2]);
    await play(x, "free"); await play(x, "free");
    expect(x.svc.next()).toBe("ad");
  });
  it("after an ad spin needs no second ad and keeps the paid spin", async () => {
    const x = make();
    await play(x, "free"); await play(x, "free"); await play(x, "ad", "respin");
    expect(x.build().next()).toBe("ad"); // survives a reload
    x.t.u = 0; // the bonus spin lands on coins
    const res = x.svc.spin("ad");
    expect(res.ok && res.spin.face).toBe("free");
    if (res.ok) await x.svc.claim(res.spin.id);
    expect([x.svc.next(), x.svc.left("paid")]).toEqual(["paid", 1]);
  });
  it("can be won again on the bonus spin, and each bonus is used once", async () => {
    const x = make();
    await play(x, "free", "respin"); await play(x, "free", "respin"); await play(x, "free");
    expect(x.svc.state().bonus).toBeNull();
    expect(x.svc.state().used).toBe(1);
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
