import type { Clock } from "../engine/types";
import type { EconomyService } from "../economy/types";
import type { WordLockService } from "../words/lock";
import type { Prize, WheelConfig, WheelFace } from "./config";

export type SpinMethod = "free" | "ad" | "paid";
/** Spins of one day, in order. The length of this list is the daily limit. */
export const DAY_PLAN: readonly SpinMethod[] = ["free", "free", "ad", "paid"];

export interface PendingSpin { readonly id: string; readonly face: WheelFace; readonly prize: Prize }
export interface WheelState { day: string; used: number; credit: boolean; seq: number; pending: PendingSpin | null }
export interface WheelStore { load(): WheelState | null; save(s: WheelState): void }
export type SpinResult = { ok: true; spin: PendingSpin } | { ok: false; reason: "limit" | "order" | "needs_ad" | "needs_payment" };

export const dayOf = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Wheel rules: the prize is drawn and saved before any animation, and applied once by `claim`. */
export class WheelService {
  private busy = false;
  constructor(private readonly cfg: WheelConfig, private readonly store: WheelStore, private readonly economy: EconomyService,
    private readonly words: WordLockService, private readonly playerId: string, private readonly clock: Clock, private readonly random: () => number) {}

  state(): WheelState {
    const today = dayOf(this.clock.now());
    const s = this.store.load();
    // only a LATER day resets: turning the device clock back gives nothing
    if (s && today <= s.day) return s;
    const fresh: WheelState = { day: today, used: 0, credit: false, seq: s?.seq ?? 0, pending: s?.pending ?? null };
    this.store.save(fresh);
    return fresh;
  }

  next(): SpinMethod | null { return DAY_PLAN[this.state().used] ?? null; }
  left(m: SpinMethod): number { return DAY_PLAN.slice(this.state().used).filter((x) => x === m).length; }

  /** `cleared`: the ad was watched, or the payment was confirmed. A respin credit waives both. */
  spin(method: SpinMethod, cleared = false): SpinResult {
    const s = this.state();
    if (s.pending) return { ok: true, spin: s.pending };
    if (s.used >= DAY_PLAN.length) return { ok: false, reason: "limit" };
    if (DAY_PLAN[s.used] !== method) return { ok: false, reason: "order" };
    if (method !== "free" && !s.credit && !cleared) return { ok: false, reason: method === "ad" ? "needs_ad" : "needs_payment" };
    const face: WheelFace = method === "paid" ? "paid" : "free";
    const list = this.cfg[face];
    const prize = list[Math.min(list.length - 1, Math.floor(this.random() * list.length))]!;
    const spin: PendingSpin = { id: `${s.day}#${s.seq + 1}@${this.clock.now()}`, face, prize };
    // the credit is used up by the next spin and never adds a spin to the day
    this.store.save({ day: s.day, used: s.used + 1, credit: false, seq: s.seq + 1, pending: spin });
    return { ok: true, spin };
  }

  /** Applies the pending prize once. `deleteWords` is the player's answer for the full clean-up. */
  async claim(id: string, deleteWords = false): Promise<boolean> {
    const s = this.state();
    if (this.busy || s.pending?.id !== id) return false;
    this.busy = true;
    try {
      const p = s.pending.prize;
      if (p.kind === "coins" || p.kind === "diamonds") {
        const paid = await this.economy.apply({ id: `wheel:${id}`, playerId: this.playerId, coinsDelta: p.kind === "coins" ? p.amount : 0,
          diamondsDelta: p.kind === "diamonds" ? p.amount : 0, cupsDelta: 0, reason: "wheel_prize", at: this.clock.now() });
        if (!paid.ok && paid.reason !== "duplicate") return false;
      } else if (p.kind === "pause") this.words.pause(p.hours);
      else if (p.kind === "clearAll" && deleteWords) this.words.clearAll();
      this.store.save({ ...this.state(), pending: null, ...(p.kind === "respin" ? { credit: true } : {}) });
      return true;
    } finally { this.busy = false; }
  }
}
