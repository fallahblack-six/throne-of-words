import type { Settings } from "./settings-store";

const base = (): string => import.meta.env.BASE_URL;

/** Events that can grant user activation (a touch "pointerdown" does not). */
const UNLOCK_EVENTS = ["pointerdown", "pointerup", "touchend", "click", "keydown"] as const;

/** No effect files exist yet, so nothing is played (no placeholder audio). To add a click later: put the file in public/assets/audio/ and register it, e.g. { click: "click.mp3" }. */
export const SFX_FILES: Record<string, string> = {};

/**
 * Game audio: looping background music and button effects, each with its own on/off + volume.
 * Music is requested as soon as the app starts. If the browser blocks autoplay, it starts on the first
 * tap/click/key; the listeners stay until playback really starts.
 */
export class GameAudio {
  private music: HTMLAudioElement | null = null;
  private cfg: Settings | null = null;
  private armed = false;
  private readonly unlock = (): void => this.start();

  apply(s: Settings): void {
    this.cfg = s;
    if (typeof Audio === "undefined") return;
    if (!this.music) {
      this.music = new Audio(new URL(`${base()}assets/audio/music.mp3`, document.baseURI).href);
      this.music.loop = true;
      this.music.preload = "auto";
    }
    this.music.volume = Math.min(1, Math.max(0, s.musicVolume / 100));
    if (!s.music) { this.music.pause(); return; }
    this.arm();
    this.start();
  }

  private arm(): void {
    if (this.armed) return;
    this.armed = true;
    for (const e of UNLOCK_EVENTS) window.addEventListener(e, this.unlock, { capture: true });
  }

  private disarm(): void {
    if (!this.armed) return;
    this.armed = false;
    for (const e of UNLOCK_EVENTS) window.removeEventListener(e, this.unlock, { capture: true });
  }

  private start(): void {
    const m = this.music;
    if (!m || !this.cfg?.music) return;
    try { void Promise.resolve(m.play()).then(() => this.disarm(), () => { /* blocked: keep listening */ }); } catch { /* ignore */ }
  }

  /** Plays a registered effect; silently does nothing if it has no file. Returns true if playback started. */
  playSfx(name: string): boolean {
    const file = SFX_FILES[name];
    const c = this.cfg;
    if (!c || !c.sound || c.effectsVolume === 0 || !file || typeof Audio === "undefined") return false;
    try {
      const a = new Audio(new URL(`${base()}assets/audio/${file}`, document.baseURI).href);
      a.volume = Math.min(1, c.effectsVolume / 100);
      void Promise.resolve(a.play()).catch(() => { /* ignore */ });
      return true;
    } catch { return false; }
  }

  /** Every button press goes through the effects system (one global listener). */
  installButtonSounds(): () => void {
    const on = (e: Event): void => {
      const b = (e.target as HTMLElement | null)?.closest?.("button");
      if (b && !(b as HTMLButtonElement).disabled) this.playSfx("click");
    };
    document.addEventListener("click", on, true);
    return () => document.removeEventListener("click", on, true);
  }
}
