import { afterEach, describe, expect, it, vi } from "vitest";
import { GameAudio } from "../src/client/app/audio";
import { DEFAULT_SETTINGS } from "../src/client/app/settings-store";

function setup(allowed: { v: boolean }) {
  const play = vi.fn(() => (allowed.v ? Promise.resolve() : Promise.reject(new Error("blocked"))));
  const pause = vi.fn();
  vi.stubGlobal("Audio", class { loop = false; volume = 1; preload = ""; play = play; pause = pause; });
  vi.stubGlobal("document", { baseURI: "http://localhost/" });
  const win = new EventTarget();
  vi.stubGlobal("window", win);
  const fire = async (type: string) => { win.dispatchEvent(new Event(type)); await new Promise((r) => setTimeout(r, 0)); };
  return { play, pause, fire };
}

describe("music autoplay", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("requests playback as soon as the app starts", () => {
    const t = setup({ v: true });
    new GameAudio().apply(DEFAULT_SETTINGS);
    expect(t.play).toHaveBeenCalledTimes(1);
  });

  it("keeps retrying until a gesture is accepted, then stops listening", async () => {
    const allowed = { v: false };
    const t = setup(allowed);
    new GameAudio().apply(DEFAULT_SETTINGS);
    await t.fire("pointerdown");
    allowed.v = true;
    await t.fire("touchend");
    expect(t.play).toHaveBeenCalledTimes(3);
    await t.fire("click");
    expect(t.play).toHaveBeenCalledTimes(3);
  });

  it("respects a saved music-off setting", async () => {
    const t = setup({ v: true });
    new GameAudio().apply({ ...DEFAULT_SETTINGS, music: false });
    await t.fire("click");
    expect(t.play).not.toHaveBeenCalled();
  });
});
