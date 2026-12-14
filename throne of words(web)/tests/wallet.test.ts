import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { Transaction, WalletBalance } from "../src/shared/economy";
import { LocalEconomyService, WALLET_KEY } from "../src/client/app/local-economy";
import { WordLockService } from "../src/shared/words/lock";
import { localWheelStore, localWordStore } from "../src/client/app/wheel-store";
import { parseWheelConfig, WheelService } from "../src/shared/wheel";
import { artFile } from "../src/client/ui/art-text";
import wheelJson from "../data/config/wheel.json";
import { FakeClock } from "./helpers";

const memory = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const tx = (id: string, over: Partial<Transaction> = {}): Transaction =>
  ({ id, playerId: "p", coinsDelta: 0, diamondsDelta: 0, cupsDelta: 0, reason: "test", at: 1, ...over });

describe("central wallet", () => {
  it("applies every id once, even after a reload", async () => {
    const st = memory();
    const w = new LocalEconomyService(st, 500);
    expect((await w.apply(tx("a", { coinsDelta: 100, diamondsDelta: 20, cupsDelta: 2 }))).ok).toBe(true);
    expect(await w.apply(tx("a", { coinsDelta: 100 }))).toEqual({ ok: false, reason: "duplicate" });
    const again = new LocalEconomyService(st, 500);
    expect(await again.apply(tx("a", { coinsDelta: 100 }))).toEqual({ ok: false, reason: "duplicate" });
    expect(again.snapshot()).toEqual({ coins: 600, diamonds: 20, cups: 2 });
    expect(again.transactions()).toHaveLength(1);
  });
  it("spends coins and diamonds, and a failed purchase changes nothing", async () => {
    const w = new LocalEconomyService(memory(), 100);
    await w.apply(tx("gift", { diamondsDelta: 50 }));
    expect((await w.apply(tx("buy1", { coinsDelta: -60, diamondsDelta: -10 }))).ok).toBe(true);
    expect(await w.apply(tx("buy2", { coinsDelta: -60 }))).toEqual({ ok: false, reason: "insufficient_funds" });
    expect(await w.apply(tx("buy3", { coinsDelta: 5, diamondsDelta: -999 }))).toEqual({ ok: false, reason: "insufficient_funds" });
    expect(await w.apply(tx("bad", { coinsDelta: 1.5 }))).toEqual({ ok: false, reason: "invalid" });
    expect(w.snapshot()).toEqual({ coins: 40, diamonds: 40, cups: 0 });
    expect(w.transactions()).toHaveLength(2);
  });
  it("cups never go below zero", async () => {
    const w = new LocalEconomyService(memory(), 0);
    await w.apply(tx("lose", { cupsDelta: -3 }));
    expect(w.snapshot().cups).toBe(0);
  });
  it("tells every counter at once and stops after unsubscribe", async () => {
    const w = new LocalEconomyService(memory(), 10);
    const seen: WalletBalance[] = [];
    const stop = w.subscribe((b) => seen.push(b));
    await w.apply(tx("x", { coinsDelta: 5 }));
    stop();
    await w.apply(tx("y", { coinsDelta: 5 }));
    expect(seen.map((b) => b.coins)).toEqual([10, 15]);
  });
  it("migrates the old wallet", () => {
    const st = memory();
    st.setItem("tow.wallet.v1", JSON.stringify({ coins: 77, cups: 4, diamonds: 9 }));
    expect(new LocalEconomyService(st, 500).snapshot()).toEqual({ coins: 77, cups: 4, diamonds: 9 });
    expect(st.m.has(WALLET_KEY)).toBe(false);
  });
  it("a wheel prize paid just before a crash is not paid again", async () => {
    const st = memory(), w = new LocalEconomyService(st, 0), store = localWheelStore(st);
    const svc = new WheelService(parseWheelConfig(wheelJson), store, w, new WordLockService(localWordStore(st), () => 5), "p", new FakeClock(5), () => 0);
    const r = svc.spin("free");
    if (!r.ok) throw new Error("no spin");
    const beforeClaim = store.load()!;
    await svc.claim(r.spin.id);
    const paid = w.snapshot().coins;
    store.save(beforeClaim); // the pending prize is still stored, as after a crash
    expect(await svc.claim(r.spin.id)).toBe(true); // clears the pending prize
    expect(w.snapshot().coins).toBe(paid);
    expect(store.load()!.pending).toBeNull();
  });
  it("menu and wheel art without painted numbers exist for both languages", () => {
    for (const screen of ["menu", "wheel"] as const) for (const lang of ["fa", "en"] as const)
      expect(existsSync(fileURLToPath(new URL(`../public/assets/desktop/${artFile(screen, lang)}.webp`, import.meta.url)))).toBe(true);
  });
});
