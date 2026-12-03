import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, sanitizeSettings } from "./settings";
import { LANGUAGES } from "../vocabulary/languages";
import { loadVocabulary } from "../vocabulary/loader";

describe("settings", () => {
  it("never accepts a pending language", () => {
    expect(sanitizeSettings({ language: "tr" }).language).toBe("en");
    expect(sanitizeSettings({ language: "ar" }).language).toBe("en");
    expect(sanitizeSettings({ language: "fa" }).language).toBe("fa");
  });
  it("falls back to defaults on garbage input", () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings("x")).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings({ language: "xx", music: "yes" })).toEqual(DEFAULT_SETTINGS);
  });
});

describe("volume settings", () => {
  it("defaults are 70% effects and 60% music", () => {
    expect(DEFAULT_SETTINGS.effectsVolume).toBe(70);
    expect(DEFAULT_SETTINGS.musicVolume).toBe(60);
  });
  it("clamps volumes to 0-100 and rejects non-numbers", () => {
    expect(sanitizeSettings({ effectsVolume: 150, musicVolume: -4 })).toMatchObject({ effectsVolume: 100, musicVolume: 0 });
    expect(sanitizeSettings({ effectsVolume: "x", musicVolume: NaN })).toMatchObject({ effectsVolume: 70, musicVolume: 60 });
    expect(sanitizeSettings({ effectsVolume: 33.4 }).effectsVolume).toBe(33);
  });
  it("old saved settings without volumes still load with defaults", () => {
    expect(sanitizeSettings({ language: "fa", music: false, sound: true })).toMatchObject({ language: "fa", music: false, effectsVolume: 70, musicVolume: 60 });
  });
});

describe("languages", () => {
  it("Persian and English are available; Turkish and Arabic are clearly pending", () => {
    expect(LANGUAGES.fa.status).toBe("available");
    expect(LANGUAGES.en.status).toBe("available");
    expect(LANGUAGES.tr.status).toBe("pending");
    expect(LANGUAGES.ar.status).toBe("pending");
  });
  it("RTL for Persian and Arabic, LTR for English and Turkish", () => {
    expect([LANGUAGES.fa.dir, LANGUAGES.ar.dir, LANGUAGES.en.dir, LANGUAGES.tr.dir]).toEqual(["rtl", "rtl", "ltr", "ltr"]);
  });
  it("refuses to load vocabulary for pending languages", async () => {
    await expect(loadVocabulary("tr")).rejects.toThrow();
    await expect(loadVocabulary("ar")).rejects.toThrow();
  });
});
