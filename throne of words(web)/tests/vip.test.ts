import { describe, expect, it } from "vitest";
import raw from "../data/config/vip.json";
import { localWordStore } from "../src/client/app/wheel-store";
import { buyVip, NO_PAYMENT_PROVIDER, type PaymentProvider, type VipProduct } from "../src/shared/vip";
import { lastWeeklyClean, WordLockService } from "../src/shared/words/lock";

const H = 3_600_000, NOW = new Date(2026, 11, 22, 12).getTime();
const products = raw.products as VipProduct[];
const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const make = (st = memory(), t = { now: NOW }) => ({ st, t, words: new WordLockService(localWordStore(st), () => t.now) });
const paid = (receiptId: string): PaymentProvider => ({ purchase: async () => ({ status: "verified", receiptId }) });

describe("VIP", () => {
  it("has the four prices", () => expect(products.map((p) => p.price)).toEqual(["$0.99", "$4.99", "$9.99", "$10.99"]));
  it("uses exactly one stored reward, keeps the stock after reload, refuses an empty one", () => {
    const x = make();
    expect(x.words.use("h1")).toBe("empty");
    x.words.grant("h1", "a"); x.words.grant("h1", "b"); x.words.grant("h1", "b");
    const again = make(x.st).words;
    expect(again.stock("h1")).toBe(2);
    expect(again.use("h1")).toBe("ok");
    expect([again.stock("h1"), again.pausedUntil()]).toEqual([1, NOW + H]);
    expect(again.saveWord("apple", "en")).toBe(false);
  });
  it("adds time instead of losing it and keeps old words on timed clean-ups", () => {
    const x = make();
    x.words.saveWord("apple", "en");
    x.words.grant("h1", "a"); x.words.grant("h24", "b");
    x.words.use("h1"); x.words.use("h24");
    expect(x.words.pausedUntil()).toBe(NOW + 25 * H);
    expect(x.words.list().length).toBe(1);
  });
  it("full clean-up removes only this player's words and does not block new ones", () => {
    const a = make(), b = make();
    a.words.grant("all", "a");
    expect(a.words.use("all")).toBe("nothing");
    a.words.saveWord("apple", "en"); b.words.saveWord("apple", "en");
    expect(a.words.use("all")).toBe("ok");
    expect([a.words.list().length, b.words.list().length]).toEqual([0, 1]);
    expect(a.words.saveWord("pear", "en")).toBe(true);
  });
  it("gives nothing without a verified payment, and the bundle once per receipt", async () => {
    const x = make(), bundle = products[3]!;
    x.words.saveWord("apple", "en");
    expect(await buyVip(NO_PAYMENT_PROVIDER, x.words, bundle)).toBe("unavailable");
    expect(await buyVip({ purchase: async () => ({ status: "cancelled" }) }, x.words, bundle)).toBe("cancelled");
    expect([x.words.list().length, x.words.pausedUntil()]).toEqual([1, 0]);
    expect(await buyVip(paid("r1"), x.words, bundle)).toBe("verified");
    expect(await buyVip(paid("r1"), x.words, bundle)).toBe("duplicate");
    expect([x.words.list().length, x.words.pausedUntil()]).toEqual([0, NOW + 24 * H]);
  });
  it("cleans every word each Saturday morning", () => {
    const x = make();
    x.words.saveWord("apple", "en");
    x.t.now = lastWeeklyClean(NOW) + 7 * 24 * H - 1;
    expect(x.words.list().length).toBe(1);
    x.t.now += 1;
    expect(x.words.list().length).toBe(0);
  });
});
