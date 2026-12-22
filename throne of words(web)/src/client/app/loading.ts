import artText from "../../../data/config/art-text.json";

/** How long the loading screen stays at least (ms). Raise these numbers to make loading last longer. */
export const STARTUP_MIN_MS = 5000;
export const MATCH_MIN_MS = 2500;
/** Pause at 100% before the screen closes, so the full bar is seen. */
export const FINISH_HOLD_MS = 350;

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

/** Shown progress 0..1: never faster than the time curve and never ahead of the real work. */
export function loadingProgress(elapsedMs: number, realFraction: number, minMs: number): number {
  const t = clamp01(elapsedMs / Math.max(1, minMs));
  const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // slow start, steady middle, soft finish
  return Math.min(eased, clamp01(realFraction));
}

/** Done only when the minimum time has passed and the real work has finished. */
export const isLoadingDone = (elapsedMs: number, realFraction: number, minMs: number): boolean => elapsedMs >= minMs && realFraction >= 1;

/** Preloads images (art) and reports 0..1; a failed image counts as done so loading never hangs. */
export function preloadImages(urls: readonly string[], onProgress: (fraction: number) => void): Promise<void> {
  let done = 0;
  const step = (): void => { done += 1; onProgress(done / Math.max(1, urls.length)); };
  return Promise.all(urls.map((u) => new Promise<void>((res) => {
    const img = new Image();
    img.onload = img.onerror = () => { step(); res(); };
    img.src = u;
  }))).then(() => undefined);
}

/** Approved art for both languages: the original (English) and the Persian variant with only its letters erased. */
const ART_FILES = Object.entries(artText).filter(([k]) => !k.startsWith("_"))
  .flatMap(([, c]) => { const v = c as { art: string; live?: unknown }; return [v.live ? `${v.art}-en` : v.art, `${v.art}-fa`]; });

export const PRELOAD_ART = [
  "desktop/menu-bg-v2", "desktop/menu-edge-left", "desktop/menu-edge-right", "desktop/menu-edge-top", "desktop/menu-edge-bottom",
  "desktop/vs-bg", "desktop/leaderboard-bg", "desktop/play-bg-v3", "desktop/settings-hub-bg", "desktop/settings-panel-bg",
  ...ART_FILES.map((f) => `desktop/${f}`),
  "windows/language-bg", "windows/login-bg", "windows/about-bg", "windows/share-bg",
  "windows/flag-en", "windows/flag-fa", "windows/flag-tr", "windows/flag-ar",
];
