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

/**
 * Persian letter emblems: public/assets/letters/fa/<4-digit hex code point>.png (e.g. 0627.png = alef).
 * 32 letters. Alef (0627) and alef-madda (0622) are one letter and both show the alef-madda emblem. Arabic look-alikes map to the Persian letter.
 */
export const FA_EMBLEM_SIZE = { w: 520, h: 560 } as const;
/** Code points (no Persian text in screen code): آ ب پ ت ث ج چ ح خ د ذ ر ز ژ س ش ص ض ط ظ ع غ ف ق ک گ ل م ن و ه ی */
const FA_CODES = [0x0622, 0x0628, 0x067e, 0x062a, 0x062b, 0x062c, 0x0686, 0x062d, 0x062e, 0x062f, 0x0630, 0x0631, 0x0632, 0x0698, 0x0633, 0x0634, 0x0635, 0x0636, 0x0637, 0x0638, 0x0639, 0x063a, 0x0641, 0x0642, 0x06a9, 0x06af, 0x0644, 0x0645, 0x0646, 0x0648, 0x0647, 0x06cc] as const;
export const FA_EMBLEM_LETTERS: readonly string[] = FA_CODES.map((c) => String.fromCodePoint(c));
/** Arabic look-alikes -> Persian letter (ي ى -> ی, ك -> ک, ە ۀ ة -> ه). */
const FA_ALIASES: Readonly<Record<string, string>> = Object.fromEntries(
  ([[0x0627, 0x0622], [0x064a, 0x06cc], [0x0649, 0x06cc], [0x0643, 0x06a9], [0x06d5, 0x0647], [0x06c0, 0x0647], [0x0629, 0x0647]] as const).map(([a, b]) => [String.fromCodePoint(a), String.fromCodePoint(b)]),
);

const faLetter = (letter: string): string | null => {
  const l = letter.trim();
  const m = FA_ALIASES[l] ?? l;
  return FA_EMBLEM_LETTERS.includes(m) ? m : null;
};

export function faEmblemFile(letter: string): string | null {
  const m = faLetter(letter);
  return m ? `${m.codePointAt(0)!.toString(16).padStart(4, "0")}.png` : null;
}
export const faEmblemPath = (letter: string): string | null => {
  const f = faEmblemFile(letter);
  return f ? `assets/letters/fa/${f}` : null;
};

/** Emblem path for the letter in the given language, or null (then the text letter is shown). */
export const letterEmblemPath = (letter: string, lang: string): string | null =>
  lang === "en" ? emblemPath(letter) : lang === "fa" ? faEmblemPath(letter) : null;

export const letterEmblemUrl = (letter: string, lang: string): string | null => {
  const p = letterEmblemPath(letter, lang);
  return p ? new URL(`${import.meta.env.BASE_URL}${p}`, document.baseURI).href : null;
};

let faPreloaded = false;
export function preloadFaEmblems(): void {
  if (faPreloaded || typeof Image === "undefined") return;
  faPreloaded = true;
  for (const l of FA_EMBLEM_LETTERS) { const img = new Image(); img.decoding = "async"; img.src = letterEmblemUrl(l, "fa")!; }
}
