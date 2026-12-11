/**
 * Letter emblems for the Offline gameplay screen (approved art: gold letter, laurels, purple base).
 * English A-Z only for now; any other letter (e.g. Persian) keeps the existing text letter.
 * Files: public/assets/letters/en/<A-Z>.png, transparent PNG, all the same size.
 */
export const EMBLEM_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
export const EMBLEM_SIZE = { w: 300, h: 264 } as const;

/** File name (A.png ... Z.png) for an English letter, or null when no emblem exists for it. */
export function emblemFile(letter: string): string | null {
  const l = letter.trim().toUpperCase();
  return l.length === 1 && EMBLEM_LETTERS.includes(l) ? `${l}.png` : null;
}

/** Public path of the emblem (relative to the site root), or null. */
export const emblemPath = (letter: string): string | null => {
  const f = emblemFile(letter);
  return f ? `assets/letters/en/${f}` : null;
};

/** Full URL in the browser (respects Vite's base). */
export const emblemUrl = (letter: string): string | null => {
  const p = emblemPath(letter);
  return p ? new URL(`${import.meta.env.BASE_URL}${p}`, document.baseURI).href : null;
};

let preloaded = false;
/** Warm the browser cache so the emblem appears instantly when the card changes. */
export function preloadEmblems(): void {
  if (preloaded || typeof Image === "undefined") return;
  preloaded = true;
  for (const l of EMBLEM_LETTERS) { const img = new Image(); img.decoding = "async"; img.src = emblemUrl(l)!; }
}
