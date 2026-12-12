import type { Clock } from "../engine/types";
import type { EconomyService } from "../economy/types";
import { pickWeighted, type Prize, type WheelConfig } from "./config";

/** A spin whose prize is decided but not yet paid. Stored BEFORE any animation plays. */
export interface PendingSpin { readonly id: string; readonly segment: number; readonly prize: Prize; readonly fromChest: boolean }
export interface WheelState { day: string; used: number; seq: number; pending: PendingSpin | null }
export interface WheelStore { load(): WheelState | null; save(s: WheelState): void }

export type SpinResult = { ok: true; spin: PendingSpin; resumed: boolean } | { ok: false; reason: "no_spins" };
export type ClaimResult = { ok: true; prize: Prize } | { ok: false; reason: "nothing_to_claim" };

/** Local calendar day (YYYY-MM-DD) for the daily free-spin reset. */
export const dayOf = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/**
 * Wheel of Fortune rules. Server-transferable: the prize is drawn here (never by the UI or the animation),
 * saved as `pending`, and paid exactly once into the ONE wallet by `claim`.
 */
export class WheelService {
  private busy = false;
  constructor(private readonly cfg: WheelConfig, private readonly store: WheelStore, private readonly economy: EconomyService,
    private readonly playerId: string, private readonly clock: Clock, private readonly random: () => number) {}

  /** Current state with the daily reset applied (an unclaimed prize survives the new day). */
  state(): WheelState {
    const today = dayOf(this.clock.now());
    const s = this.store.load();
    const fresh: WheelState = { day: today, used: 0, seq: s?.seq ?? 0, pending: s?.pending ?? null };
    if (!s || s.day !== today || !Number.isInteger(s.used) || s.used < 0) { this.store.save(fresh); return fresh; }
    return s;
  }

  freeLeft(): number { return Math.max(0, this.cfg.freeSpinsPerDay - this.state().used); }

  /** Draws a prize. An unclaimed spin is returned again instead of a new one (no double spins). */
  spin(): SpinResult {
    const s = this.state();
    if (s.pending) return { ok: true, spin: s.pending, resumed: true };
    if (s.used >= this.cfg.freeSpinsPerDay) return { ok: false, reason: "no_spins" };
    const segment = pickWeighted(this.cfg.segments, this.random());
    const seg = this.cfg.segments[segment]!;
    const fromChest = seg.kind === "chest";
    const prize: Prize = fromChest ? this.cfg.chest[pickWeighted(this.cfg.chest, this.random())]! : { id: seg.id, kind: seg.kind as Prize["kind"], amount: seg.amount, chance: seg.chance };
    const spin: PendingSpin = { id: `${s.day}#${s.seq + 1}@${this.clock.now()}`, segment, prize, fromChest };
    this.store.save({ day: s.day, used: s.used + 1, seq: s.seq + 1, pending: spin });
    return { ok: true, spin, resumed: false };
  }

  /** Pays the pending prize once; repeated or stale claims pay nothing. */
  async claim(id: string): Promise<ClaimResult> {
    const s = this.state();
    if (this.busy || !s.pending || s.pending.id !== id) return { ok: false, reason: "nothing_to_claim" };
    this.busy = true;
    try {
      const prize = s.pending.prize;
      // paid first, cleared second: a crash in between is safe because the same id is never paid twice
      const paid = await this.economy.apply({ id: `wheel:${id}`, playerId: this.playerId, coinsDelta: prize.kind === "coins" ? prize.amount : 0,
        diamondsDelta: prize.kind === "diamonds" ? prize.amount : 0, cupsDelta: 0, reason: "wheel_prize", at: this.clock.now() });
      if (!paid.ok && paid.reason !== "duplicate") return { ok: false, reason: "nothing_to_claim" };
      this.store.save({ ...this.state(), pending: null });
      return paid.ok ? { ok: true, prize } : { ok: false, reason: "nothing_to_claim" };
    } finally { this.busy = false; }
  }
}
