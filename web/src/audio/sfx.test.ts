// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { SFX_FILES, configureSfx, installButtonSounds, playSfx } from "./sfx";

afterEach(() => { delete SFX_FILES.click; vi.restoreAllMocks(); });

describe("sound effects system", () => {
  it("plays nothing when an effect has no file (no fake audio)", () => {
    configureSfx({ enabled: true, volume: 70 });
    expect(playSfx("click")).toBe(false);
  });
  it("respects the on/off switch and uses the effects volume", () => {
    SFX_FILES.click = "click.mp3";
    const volumes: number[] = [];
    vi.stubGlobal("Audio", class { volume = 1; constructor() { /* */ } play() { volumes.push(this.volume); return Promise.resolve(); } });
    configureSfx({ enabled: false, volume: 70 });
    expect(playSfx("click")).toBe(false);
    configureSfx({ enabled: true, volume: 40 });
    expect(playSfx("click")).toBe(true);
    expect(volumes).toEqual([0.4]);
    vi.unstubAllGlobals();
  });
  it("button presses are routed through the effects system", () => {
    SFX_FILES.click = "click.mp3";
    const play = vi.fn(() => Promise.resolve());
    vi.stubGlobal("Audio", class { volume = 1; play = play; });
    configureSfx({ enabled: true, volume: 70 });
    const off = installButtonSounds();
    const b = document.createElement("button"); document.body.appendChild(b); b.click();
    expect(play).toHaveBeenCalledTimes(1);
    off(); b.click();
    expect(play).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});
