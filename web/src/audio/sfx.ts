/**
 * Sound-effects system. Effects and music are independent: this module only reads the effects settings
 * (sound on/off + effects volume); the music player never touches it.
 *
 * No effect files exist in the project yet, so SFX_FILES is empty and nothing is played (no placeholder audio).
 * To add a button click later: put the file in web/public/assets/audio/ and register it, e.g. { click: "click.mp3" }.
 */
const base = typeof import.meta !== "undefined" ? import.meta.env.BASE_URL : "/";

export const SFX_FILES: Record<string, string> = {};

let enabled = true;
let volume = 0.7;

export function configureSfx(opts: { enabled: boolean; volume: number }) {
  enabled = opts.enabled;
  volume = Math.min(1, Math.max(0, opts.volume / 100));
}

/** Plays a registered effect; silently does nothing if the effect has no file. Returns true if playback was started. */
export function playSfx(name: string): boolean {
  const file = SFX_FILES[name];
  if (!enabled || volume === 0 || !file || typeof Audio === "undefined") return false;
  try {
    const a = new Audio(`${base}assets/audio/${file}`);
    a.volume = volume;
    void Promise.resolve(a.play()).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

/** All button presses go through the effects system (one global listener). Returns a cleanup function. */
export function installButtonSounds(): () => void {
  const on = (e: Event) => {
    const el = (e.target as HTMLElement | null)?.closest?.("button");
    if (el && !(el as HTMLButtonElement).disabled) playSfx("click");
  };
  document.addEventListener("click", on, true);
  return () => document.removeEventListener("click", on, true);
}
