import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { AUTH_AVAILABLE, submitCredentials, validateCredentials } from "../src/client/app/auth";
import { DEFAULT_SETTINGS, loadSettings, sanitizeSettings, saveSettings, SETTINGS_KEY } from "../src/client/app/settings-store";
import { gameLink } from "../src/client/app/share";
import { HUB_BACK, HUB_CLOSE, HUB_ITEMS } from "../src/client/ui/settings-hub";
import { CROPS, fitCrop, FRAME_CONTENT, H, W } from "../src/client/ui/settings-layout";
import { SETTINGS_EN, SETTINGS_FA } from "../src/client/ui/settings-strings";
import { STRINGS } from "../src/client/ui/strings";

const file = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };

describe("Settings: sound store", () => {
  it("falls back to defaults and clamps bad values", () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings({ sound: "x", music: 1, effectsVolume: 500, musicVolume: -9 })).toEqual({ sound: true, music: true, effectsVolume: 100, musicVolume: 0 });
    expect(sanitizeSettings({ effectsVolume: 33.6 }).effectsVolume).toBe(34);
  });
  it("persists and reloads; broken storage falls back to defaults", () => {
    const st = memory();
    saveSettings(st, { sound: false, music: false, effectsVolume: 10, musicVolume: 20 });
    expect(loadSettings(st)).toEqual({ sound: false, music: false, effectsVolume: 10, musicVolume: 20 });
    st.setItem(SETTINGS_KEY, "{not json");
    expect(loadSettings(st)).toEqual(DEFAULT_SETTINGS);
  });
});

describe("Settings: login stays honest (no backend)", () => {
  it("validates email and password", () => {
    expect(validateCredentials({ email: "a@b.co", password: "12345678" })).toEqual([]);
    expect(validateCredentials({ email: "nope", password: "123" })).toEqual(["email", "password"]);
  });
  it("never pretends to sign in", async () => {
    expect(AUTH_AVAILABLE).toBe(false);
    expect(await submitCredentials({ email: "a@b.co", password: "12345678" })).toEqual({ ok: false, reason: "unavailable" });
  });
});

describe("Settings: share link, layout, texts, assets", () => {
  it("the game link has no #route", () => {
    expect(gameLink({ origin: "https://x.io", pathname: "/g/", search: "?a=1" })).toBe("https://x.io/g/?a=1");
  });
  it("every window interior fits the frame without being stretched or cut", () => {
    for (const c of Object.values(CROPS)) {
      const { rect, scale } = fitCrop(c.crop);
      expect(rect.x0).toBeGreaterThanOrEqual(FRAME_CONTENT.x0 - 0.01); expect(rect.x1).toBeLessThanOrEqual(FRAME_CONTENT.x1 + 0.01);
      expect(rect.y0).toBeGreaterThanOrEqual(FRAME_CONTENT.y0 - 0.01); expect(rect.y1).toBeLessThanOrEqual(FRAME_CONTENT.y1 + 0.01);
      expect(scale).toBeGreaterThan(0.3);
      expect(c.crop.x1).toBeLessThanOrEqual(W); expect(c.crop.y1).toBeLessThanOrEqual(H);
    }
    for (const i of HUB_ITEMS) { expect(i.at.x0).toBeGreaterThanOrEqual(FRAME_CONTENT.x0); expect(i.at.x1).toBeLessThanOrEqual(FRAME_CONTENT.x1); }
  });
  it("the hub has six tiles on the approved art, inside it and not overlapping", () => {
    expect(HUB_ITEMS.map((i) => i.id)).toEqual(["sound", "language", "login", "about", "share", "guide"]);
    const rs = [...HUB_ITEMS.map((i) => i.at), HUB_BACK, HUB_CLOSE];
    for (const x of rs) { expect(x.x0).toBeGreaterThanOrEqual(0); expect(x.x1).toBeLessThanOrEqual(1672); expect(x.y0).toBeGreaterThanOrEqual(0); expect(x.y1).toBeLessThanOrEqual(941); }
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i]!, b = rs[j]!; expect(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0).toBe(true); }
  });
  it("all settings texts exist in Persian and English", () => {
    for (const k of Object.keys(SETTINGS_EN) as (keyof typeof SETTINGS_EN)[]) {
      expect(SETTINGS_EN[k].length).toBeGreaterThan(0); expect(SETTINGS_FA[k].length).toBeGreaterThan(0);
      expect(STRINGS.en[k]).toBe(SETTINGS_EN[k]); expect(STRINGS.fa[k]).toBe(SETTINGS_FA[k]);
    }
    expect(STRINGS.fa.setSound).not.toBe(STRINGS.en.setSound);
  });
  it("the art and music are in place", () => {
    for (const f of ["desktop/settings-panel-bg.webp", "desktop/settings-hub-bg.webp", "windows/language-bg.webp", "windows/login-bg.webp", "windows/about-bg.webp", "windows/share-bg.webp", "windows/flag-en.webp", "windows/flag-fa.webp", "windows/flag-tr.webp", "windows/flag-ar.webp", "audio/music.mp3"])
      expect(existsSync(file(`public/assets/${f}`)), f).toBe(true);
  });
});
