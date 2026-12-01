const JPG = new Set(["bg", "cbg", "cupbg", "ld", "sbg"]);
const base = import.meta.env.BASE_URL;

/** URL of an image extracted from the original prototype (web/public/assets/legacy/IMG). */
export const img = (key: string): string => `${base}assets/legacy/IMG/${key}.${JPG.has(key) ? "jpg" : "webp"}`;
export const musicUrl = `${base}assets/audio/music.mp3`;
