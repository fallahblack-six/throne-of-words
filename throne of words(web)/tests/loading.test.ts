import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { FINISH_HOLD_MS, isLoadingDone, loadingProgress, MATCH_MIN_MS, PRELOAD_ART, STARTUP_MIN_MS } from "../src/client/app/loading";
import { barFill, LD_BADGE, LD_LEFT, LD_RIGHT, LD_TIP, LD_TITLE } from "../src/client/ui/loading-screen";
import { LOADING_EN, LOADING_FA } from "../src/client/ui/loading-strings";
import { STRINGS } from "../src/client/ui/strings";

const file = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));

describe("Loading screen", () => {
  it("lasts long enough (startup at least 4 s) and holds briefly at 100%", () => {
    expect(STARTUP_MIN_MS).toBeGreaterThanOrEqual(4000);
    expect(MATCH_MIN_MS).toBeGreaterThanOrEqual(2000);
    expect(FINISH_HOLD_MS).toBeGreaterThan(0);
  });
  it("progress follows time, never runs ahead of the real work, and reaches 100% only at the end", () => {
    const m = 5000;
    expect(loadingProgress(0, 1, m)).toBe(0);
    expect(loadingProgress(m, 1, m)).toBe(1);
    expect(loadingProgress(m * 2, 1, m)).toBe(1);
    expect(loadingProgress(m, 0.4, m)).toBeCloseTo(0.4);
    let prev = -1;
    for (let t = 0; t <= m; t += 250) { const p = loadingProgress(t, 1, m); expect(p).toBeGreaterThanOrEqual(prev); prev = p; }
  });
  it("is done only when time is up and the work is finished", () => {
    expect(isLoadingDone(5000, 1, 5000)).toBe(true);
    expect(isLoadingDone(4999, 1, 5000)).toBe(false);
    expect(isLoadingDone(9000, 0.9, 5000)).toBe(false);
  });
  it("the bar fills left half first, then right half", () => {
    expect(barFill(0)).toEqual({ left: 0, right: 0 });
    expect(barFill(1)).toEqual({ left: 1, right: 1 });
    const mid = barFill(0.3); expect(mid.left).toBeGreaterThan(0); expect(mid.left).toBeLessThan(1); expect(mid.right).toBe(0);
    expect(barFill(0.7).left).toBe(1); expect(barFill(0.7).right).toBeGreaterThan(0);
  });
  it("elements are inside the art and the bar halves do not touch the badge", () => {
    for (const x of [LD_TITLE, LD_BADGE, LD_LEFT, LD_RIGHT, LD_TIP]) { expect(x.x0).toBeGreaterThanOrEqual(0); expect(x.x1).toBeLessThanOrEqual(1672); expect(x.y0).toBeGreaterThanOrEqual(0); expect(x.y1).toBeLessThanOrEqual(941); }
    expect(LD_LEFT.x1).toBeLessThanOrEqual(LD_BADGE.x0 + 20); expect(LD_RIGHT.x0).toBeGreaterThanOrEqual(LD_BADGE.x1 - 20);
  });
  it("texts exist in Persian and English and the art is in place", () => {
    for (const k of Object.keys(LOADING_EN) as (keyof typeof LOADING_EN)[]) { expect(STRINGS.en[k]).toBe(LOADING_EN[k]); expect(STRINGS.fa[k]).toBe(LOADING_FA[k]); expect(LOADING_FA[k].length).toBeGreaterThan(0); }
    expect(existsSync(file("public/assets/desktop/loading-bg.webp"))).toBe(true);
    for (const n of PRELOAD_ART) expect(existsSync(file(`public/assets/${n}.webp`)), n).toBe(true);
  });
});
