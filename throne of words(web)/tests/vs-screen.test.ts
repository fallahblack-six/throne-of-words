import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { REF_H, REF_W } from "../src/client/ui/layout";
import { STRINGS } from "../src/client/ui/strings";
import { VS_BACK, VS_HOME, VS_START } from "../src/client/ui/vs-screen";

const root = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const KEYS = ["vsScreen", "vsStart", "vsBack", "vsHome"] as const;

describe("VS screen (Offline)", () => {
  it("has the approved art in place", () => {
    expect(existsSync(root("public/assets/desktop/vs-bg.webp"))).toBe(true);
  });
  it("is translated in Persian and English", () => {
    for (const k of KEYS) { expect(STRINGS.fa[k].length).toBeGreaterThan(0); expect(STRINGS.en[k].length).toBeGreaterThan(0); }
  });
  it("hotspots stay inside the art and do not overlap", () => {
    const rs = [VS_BACK, VS_HOME, VS_START];
    for (const r of rs) { expect(r.x0).toBeGreaterThanOrEqual(0); expect(r.y0).toBeGreaterThanOrEqual(0); expect(r.x1).toBeLessThanOrEqual(REF_W); expect(r.y1).toBeLessThanOrEqual(REF_H); expect(r.x1).toBeGreaterThan(r.x0); }
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
      const a = rs[i]!, b = rs[j]!;
      expect(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0).toBe(true);
    }
  });
  it("Offline opens the VS screen first and only Start Game begins the match (charge happens in play)", () => {
    const app = readFileSync(root("src/client/app.ts"), "utf8");
    expect(app).toMatch(/onOffline: vs/);
    expect(app).toMatch(/buildVsScreen\(\{ lang, avatar: loadAvatar\(localStorage\), onStart: \(\) => void play\(\), onBack: menu, onHome: menu \}\)/);
  });
});
