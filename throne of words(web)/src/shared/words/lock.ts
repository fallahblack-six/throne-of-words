import type { LanguageCode } from "../vocabulary";
import { normalizeWord } from "../vocabulary/normalize";

/** Words saved (locked) for the player, running pauses and the stored clean-up rewards: ONE record, one write. */
export interface SavedWord { readonly word: string; readonly lang: string; readonly at: number }
export type CleanReward = "h1" | "h24" | "all";
export interface Effect { readonly hours: number; readonly clearAll: boolean }
export interface WordLockState { words: SavedWord[]; pausedUntil: number; stock?: Partial<Record<CleanReward, number>>; done?: string[]; active?: CleanReward[]; cleanedAt?: number }
export interface WordLockStore { load(): WordLockState | null; save(s: WordLockState): void }

export const REWARD_EFFECT: Record<CleanReward, Effect> = {
  h1: { hours: 1, clearAll: false }, h24: { hours: 24, clearAll: false }, all: { hours: 0, clearAll: true },
};
/** The general clean-up runs every Saturday at this local hour. */
export const WEEKLY_CLEAN_HOUR = 6;
export function lastWeeklyClean(now: number): number {
  const d = new Date(now);
  d.setDate(d.getDate() - ((d.getDay() + 1) % 7));
  d.setHours(WEEKLY_CLEAN_HOUR, 0, 0, 0);
  if (d.getTime() > now) d.setDate(d.getDate() - 7);
  return d.getTime();
}

/** Same word for the lock list: normalised, with alef and alef-madda as one letter. */
const wordKey = (word: string, lang: string): string => `${lang}:${normalizeWord(lang as LanguageCode, word).replace(/\u0622/g, "\u0627")}`;

/** One instance serves ONE player: its store holds only that player's record. */
export class WordLockService {
  constructor(private readonly store: WordLockStore, private readonly now: () => number) {}
  /** Reads the record; an overdue weekly clean-up is run first, once, and remembered. */
  private state(): WordLockState {
    const s = this.store.load() ?? { words: [], pausedUntil: 0 };
    const since = lastWeeklyClean(this.now());
    if ((s.cleanedAt ?? 0) >= since) return s;
    const next = { ...s, words: s.words.filter((w) => w.at >= since), cleanedAt: since };
    this.store.save(next);
    return next;
  }
  /** A new pause is added after the running one, so no remaining time is lost. */
  private with(s: WordLockState, e: Effect): WordLockState {
    if (!e.hours) return { ...s, words: e.clearAll ? [] : s.words };
    const running = s.pausedUntil > this.now(), kind: CleanReward = e.hours === 1 ? "h1" : "h24";
    return { ...s, words: e.clearAll ? [] : s.words, active: [...new Set([...(running ? s.active ?? [] : []), kind])],
      pausedUntil: Math.max(s.pausedUntil, this.now()) + e.hours * 3_600_000 };
  }
  /** Which timed clean-ups make up the running pause; empty when none is active. */
  activeKinds(): readonly CleanReward[] { return this.pausedUntil() ? this.state().active ?? [] : []; }
  isLocked(word: string, lang: string): boolean { const k = wordKey(word, lang); return this.list().some((w) => wordKey(w.word, w.lang) === k); }
  list(): readonly SavedWord[] { return this.state().words; }
  pausedUntil(): number { const u = this.state().pausedUntil; return u > this.now() ? u : 0; }
  /** Every game mode must save words through here; returns false while saving is paused. */
  saveWord(word: string, lang: string): boolean {
    if (this.pausedUntil() || this.isLocked(word, lang)) return false;
    const s = this.state();
    this.store.save({ ...s, words: [...s.words, { word, lang, at: this.now() }] });
    return true;
  }
  stock(kind: CleanReward): number { return this.state().stock?.[kind] ?? 0; }
  /** Stores one reward; the same transaction id never counts twice. */
  grant(kind: CleanReward, txId: string): boolean {
    const s = this.state(), done = s.done ?? [];
    if (done.includes(txId)) return false;
    this.store.save({ ...s, stock: { ...s.stock, [kind]: (s.stock?.[kind] ?? 0) + 1 }, done: [...done, txId].slice(-500) });
    return true;
  }
  /** Activates a stored reward and takes one from the stock in the same write. */
  use(kind: CleanReward): "ok" | "empty" | "nothing" {
    const s = this.state(), n = s.stock?.[kind] ?? 0;
    if (n <= 0) return "empty";
    const e = REWARD_EFFECT[kind];
    if (e.clearAll && s.words.length === 0) return "nothing"; // do not waste the reward
    this.store.save({ ...this.with(s, e), stock: { ...s.stock, [kind]: n - 1 } });
    return "ok";
  }
  /** Applies a paid product once per receipt. */
  applyPurchase(e: Effect, receiptId: string): boolean {
    const s = this.state(), done = s.done ?? [], id = `buy:${receiptId}`;
    if (done.includes(id)) return false;
    this.store.save({ ...this.with(s, e), done: [...done, id].slice(-500) });
    return true;
  }
}
