import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { SHOP_BACK, SHOP_CATEGORIES } from "../src/client/ui/shop-layout";
import { STRINGS } from "../src/client/ui/strings";

const path = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const read = (p: string) => readFileSync(path(p), "utf8");
const screen = read("src/client/ui/shop-screen.ts");

describe("Shop main page", () => {
  it("has exactly the five categories, named in both languages", () => {
    expect(SHOP_CATEGORIES.map((c) => c[0])).toEqual(["coins", "diamonds", "avatars", "stickers", "special-cards"]);
    for (const [, key] of SHOP_CATEGORIES) { expect(STRINGS.en[key]).toBeTruthy(); expect(STRINGS.fa[key]).toBeTruthy(); }
    expect(STRINGS.fa.shopSoon).toBe("به‌زودی");
    expect(STRINGS.en.shopSoon).toBe("Coming Soon");
  });
  it("has no trace of a keyboard", () => {
    for (const f of ["shop-screen.ts", "shop-strings.ts", "shop-layout.ts"]) expect(read(`src/client/ui/${f}`)).not.toMatch(/keyboard|صفحه‌کلید|کیبورد/i);
  });
  it("cards and Back do not overlap and stay inside the art", () => {
    const all = [...SHOP_CATEGORIES.map((c) => c[2]), SHOP_BACK];
    all.forEach((a, i) => {
      expect(a.x0 >= 0 && a.y0 >= 0 && a.x1 <= 1672 && a.y1 <= 941).toBe(true);
      for (const b of all.slice(i + 1)) expect(a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1).toBe(false);
    });
  });
  it("only reads the wallet: no purchase, price or transaction", () => {
    expect(screen).not.toMatch(/\.apply\(|spend|grant|price|LocalEconomyService|localStorage/);
  });
  it("is opened from the menu Shop button and goes back to the menu", () => {
    expect(read("src/client/ui/menu.ts")).toContain("shop: a.onShop");
    expect(read("src/client/app.ts")).toContain("buildShopScreen({ lang, avatar: loadAvatar(localStorage), wallet: economy, onBack: menu, onCoins: coins, onDiamonds: diamonds, onAvatars: avatars })");
  });
  it("has its art for both languages", () => {
    for (const l of ["en", "fa"]) expect(existsSync(path(`public/assets/desktop/shop-bg-${l}.webp`))).toBe(true);
  });
});
