import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import config from "../data/config/avatars.json";
import { loadAvatar, loadOwned, saveAvatar, saveOwned } from "../src/client/app/profile-store";
import { InMemoryEconomyService } from "../src/shared/economy";
import { AVATAR_IDS } from "../src/shared/player/avatar";
import { buyAvatar, isOwned, type AvatarPrices } from "../src/shared/player/avatar-shop";

const prices: AvatarPrices = { king: { currency: "free" }, queen: { currency: "coins", price: 100 }, sage: { currency: "diamonds", price: 5 } };
const bank = () => new InMemoryEconomyService({ p: { coins: 150, cups: 0, diamonds: 5 } });
const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };

describe("avatars", () => {
  it("every avatar has art and a config entry", () => {
    for (const id of AVATAR_IDS) {
      expect(existsSync(`public/assets/avatars/${id}.webp`)).toBe(true);
      expect(existsSync(`public/assets/avatars/${id}-face.webp`)).toBe(true);
      expect(id in config.avatars).toBe(true);
    }
  });
  it("buys with coins and diamonds, only once", async () => {
    const e = bank();
    expect(await buyAvatar(e, "p", "queen", prices, 1)).toBe("ok");
    expect(await buyAvatar(e, "p", "queen", prices, 2)).toBe("ok");
    expect(await buyAvatar(e, "p", "sage", prices, 3)).toBe("ok");
    expect(await e.getBalance("p")).toEqual({ coins: 50, diamonds: 0, cups: 0 });
  });
  it("refuses when short of money or unpriced", async () => {
    const e = new InMemoryEconomyService({ p: { coins: 99, cups: 0 } });
    expect(await buyAvatar(e, "p", "queen", prices, 1)).toBe("insufficient_funds");
    expect(await buyAvatar(e, "p", "witch", prices, 1)).toBe("not_for_sale");
    expect((await e.getBalance("p")).coins).toBe(99);
  });
  it("keeps the choice and purchases after a reload", () => {
    const s = memory();
    saveOwned(s, "queen"); saveAvatar(s, "queen");
    expect(loadAvatar(s)).toBe("queen");
    expect(isOwned("queen", prices, loadOwned(s))).toBe(true);
    expect(isOwned("sage", prices, loadOwned(s))).toBe(false);
  });
});
