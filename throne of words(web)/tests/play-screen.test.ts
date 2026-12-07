import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { REF_H, REF_W } from "../src/client/ui/layout";
import * as M from "../src/client/ui/match-screen";
import { STRINGS } from "../src/client/ui/strings";

describe("Gameplay screen (Offline)", () => {
  it("has the approved art in place", () => {
    expect(existsSync(fileURLToPath(new URL("../public/assets/desktop/play-bg.webp", import.meta.url)))).toBe(true);
  });
  it("new texts exist in Persian and English", () => {
    for (const k of ["leave", "settings", "submit", "typeWord"] as const) { expect(STRINGS.fa[k]).toBeTruthy(); expect(STRINGS.en[k]).toBeTruthy(); }
  });
  it("all live elements stay inside the art", () => {
    const rects = Object.entries(M).filter(([k]) => k.startsWith("PLAY_")).map(([, v]) => v as M.Rect);
    expect(rects.length).toBe(13);
    for (const r of rects) { expect(r.x0).toBeGreaterThanOrEqual(0); expect(r.y0).toBeGreaterThanOrEqual(0); expect(r.x1).toBeLessThanOrEqual(REF_W); expect(r.y1).toBeLessThanOrEqual(REF_H); expect(r.x1).toBeGreaterThan(r.x0); expect(r.y1).toBeGreaterThan(r.y0); }
  });
  it("formats the clock and caps stars at 3", () => {
    expect(M.formatClock(22000)).toBe("00:22");
    expect(M.formatClock(21001)).toBe("00:22");
    expect(M.formatClock(0)).toBe("00:00");
    expect([0, 1, 2, 3, 7].map(M.starsFor)).toEqual([0, 1, 2, 3, 3]);
  });
});
