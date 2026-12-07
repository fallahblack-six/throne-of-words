/** Sound settings (ported from the previous project). The game language is stored by the app itself, not here. */
export interface Settings {
  readonly sound: boolean;
  readonly music: boolean;
  /** 0-100, sound effects and button sounds */
  readonly effectsVolume: number;
  /** 0-100, background music */
  readonly musicVolume: number;
}

export const DEFAULT_SETTINGS: Settings = { sound: true, music: true, effectsVolume: 70, musicVolume: 60 };
export const SETTINGS_KEY = "tow.settings.v1";

const vol = (v: unknown, d: number): number => (typeof v === "number" && Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : d);

/** Anything unknown or out of range falls back to the default / is clamped. */
export function sanitizeSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof Settings, unknown>>;
  return {
    sound: typeof r.sound === "boolean" ? r.sound : DEFAULT_SETTINGS.sound,
    music: typeof r.music === "boolean" ? r.music : DEFAULT_SETTINGS.music,
    effectsVolume: vol(r.effectsVolume, DEFAULT_SETTINGS.effectsVolume),
    musicVolume: vol(r.musicVolume, DEFAULT_SETTINGS.musicVolume),
  };
}

type Store = Pick<Storage, "getItem" | "setItem">;

export function loadSettings(storage: Store): Settings {
  try { return sanitizeSettings(JSON.parse(storage.getItem(SETTINGS_KEY) ?? "null")); } catch { return DEFAULT_SETTINGS; }
}

export function saveSettings(storage: Store, s: Settings): void {
  try { storage.setItem(SETTINGS_KEY, JSON.stringify(sanitizeSettings(s))); } catch { /* storage may be unavailable: settings just won't persist */ }
}
