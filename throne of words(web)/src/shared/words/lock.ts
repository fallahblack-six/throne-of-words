/** Words saved (locked) for the player. The Wheel can pause saving or erase the list. */
export interface SavedWord { readonly word: string; readonly lang: string; readonly at: number }
export interface WordLockState { words: SavedWord[]; pausedUntil: number }
export interface WordLockStore { load(): WordLockState | null; save(s: WordLockState): void }

export class WordLockService {
  constructor(private readonly store: WordLockStore, private readonly now: () => number) {}
  private state(): WordLockState { return this.store.load() ?? { words: [], pausedUntil: 0 }; }
  list(): readonly SavedWord[] { return this.state().words; }
  pausedUntil(): number { const u = this.state().pausedUntil; return u > this.now() ? u : 0; }
  /** Every game mode must save words through here; returns false while saving is paused. */
  saveWord(word: string, lang: string): boolean {
    if (this.pausedUntil()) return false;
    const s = this.state();
    this.store.save({ ...s, words: [...s.words, { word, lang, at: this.now() }] });
    return true;
  }
  /** A shorter pause never cuts a longer one that is already running. */
  pause(hours: number): void {
    const s = this.state();
    this.store.save({ ...s, pausedUntil: Math.max(s.pausedUntil, this.now() + hours * 3_600_000) });
  }
  clearAll(): void { this.store.save({ ...this.state(), words: [] }); }
}
