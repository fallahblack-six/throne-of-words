import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import packs from "../data/config/diamond-packs.json";
import { DIAMOND_CARDS } from "../src/client/ui/coins-layout";
import { STRINGS } from "../src/client/ui/strings";

const path = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const read = (p: string) => readFileSync(path(p), "utf8");

describe("Diamond packs page", () => {
  it("has exactly the six packs of the table, in order", () => {
    expect(packs.packs.map((p) => [p.diamonds, p.price])).toEqual([
      [100, "$2.99"], [300, "$4.99"], [800, "$9.99"], [1800, "$19.99"], [5700, "$49.99"], [15000, "$99.99"],
    ]);
    expect(DIAMOND_CARDS).toHaveLength(6);
  });
  it("says coming soon in both languages", () => {
    expect(STRINGS.fa.packSoon).toBe("به‌زودی فعال می‌شود");
    expect(STRINGS.en.packSoon).toBe("Coming soon");
  });
  it("opens from the Shop and goes back to it", () => {
    expect(read("src/client/ui/shop-screen.ts")).toContain('id === "diamonds" ? o.onDiamonds');
    expect(read("src/client/app.ts")).toContain("buildDiamondsScreen({ lang, avatar: loadAvatar(localStorage), wallet: economy, onBack: shop })");
  });
  it("has its art for both languages", () => {
    for (const l of ["en", "fa"]) expect(existsSync(path(`public/assets/desktop/diamonds-bg-${l}.webp`))).toBe(true);
  });
});
