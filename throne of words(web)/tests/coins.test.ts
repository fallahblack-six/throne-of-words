import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import packs from "../data/config/coin-packs.json";
import { COIN_CARDS, coinAmount } from "../src/client/ui/coins-layout";
import { STRINGS } from "../src/client/ui/strings";

const path = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const read = (p: string) => readFileSync(path(p), "utf8");

describe("Coin packs page", () => {
  it("has exactly the six packs of the table, in order", () => {
    expect(packs.packs.map((p) => [p.coins, p.price])).toEqual([
      [10000, "$2.99"], [30000, "$4.99"], [70000, "$9.99"], [160000, "$19.99"], [500000, "$49.99"], [1300000, "$99.99"],
    ]);
    expect(COIN_CARDS).toHaveLength(6);
  });
  it("formats amounts and messages in both languages", () => {
    expect(coinAmount(1300000, "en")).toBe("1,300,000");
    expect(coinAmount(10000, "fa")).toBe("۱۰٬۰۰۰");
    expect(STRINGS.fa.buySoon).toBe("خرید به‌زودی فعال می‌شود");
    expect(STRINGS.en.buySoon).toBeTruthy();
  });
  it("only reads the wallet", () => {
    expect(read("src/client/ui/coins-screen.ts")).not.toMatch(/\.apply\(|spend|grant|LocalEconomyService|localStorage|fetch\(/);
  });
  it("opens from the Shop and goes back to it", () => {
    expect(read("src/client/ui/shop-screen.ts")).toContain('id === "coins" ? o.onCoins');
    expect(read("src/client/app.ts")).toContain("buildCoinsScreen({ lang, avatar: loadAvatar(localStorage), wallet: economy, onBack: shop })");
  });
  it("has its art for both languages", () => {
    for (const l of ["en", "fa"]) expect(existsSync(path(`public/assets/desktop/coins-bg-${l}.webp`))).toBe(true);
  });
});
