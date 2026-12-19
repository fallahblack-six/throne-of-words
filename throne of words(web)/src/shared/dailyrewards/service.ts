import type { Clock } from "../engine/types";
import type { EconomyService } from "../economy";
import { DAILY_DAYS, type DailyRewardsConfig } from "./config";

/** What must survive a reload: the cycle number, how many days of it are claimed, and the calendar day of the last claim. */
export interface DailyRewardsState { readonly cycle: number; readonly claimed: number; readonly lastClaimDay: string | null }
export interface DailyRewardsStore { load(): DailyRewardsState | null; save(s: DailyRewardsState): void }

export type DayState = "claimed" | "today" | "locked";
export interface DailyRewardsStatus {
  /** One entry per day (index 0 = Day 1). "today" is the day that can be claimed right now. */
  readonly days: readonly DayState[];
  readonly canClaim: boolean;
  /** 1..7: the day the next claim pays. */
  readonly nextDay: number;
}
export type DailyClaimResult =
  | { readonly ok: true; readonly day: number; readonly coins: number; readonly diamonds: number }
  | { readonly ok: false; readonly reason: "not_ready" | "wallet" };

const EMPTY: DailyRewardsState = { cycle: 0, claimed: 0, lastClaimDay: null };

/** Local calendar day, "YYYY-MM-DD" (the player's own day, not UTC). */
export const calendarDay = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/**
 * Daily Rewards: one reward per calendar day, Day 1 to Day 7 in order. After Day 7 the next day starts a new week at Day 1.
 * Coins and diamonds of a day go to the ONE wallet in a single transaction with a deterministic id,
 * so a repeated or interrupted claim can never pay twice (and Day 7 never pays only half).
 */
export class DailyRewardsService {
  constructor(
    private readonly config: DailyRewardsConfig,
    private readonly store: DailyRewardsStore,
    private readonly economy: EconomyService,
    private readonly playerId: string,
    private readonly clock: Clock,
  ) {}

  private state(): DailyRewardsState {
    const s = this.store.load();
    if (!s) return EMPTY;
    const cycle = Number.isInteger(s.cycle) && s.cycle >= 0 ? s.cycle : 0;
    const claimed = Number.isInteger(s.claimed) ? Math.min(Math.max(0, s.claimed), DAILY_DAYS) : 0;
    return { cycle, claimed, lastClaimDay: typeof s.lastClaimDay === "string" ? s.lastClaimDay : null };
  }

  /** The week as it stands now: a finished week starts over on the next calendar day. */
  private view(s: DailyRewardsState): { cycle: number; claimed: number; claimedToday: boolean } {
    const today = calendarDay(this.clock.now());
    // a clock set backwards never lets a claim through: a last claim "in the future" counts as today
    const claimedToday = s.lastClaimDay !== null && s.lastClaimDay >= today;
    if (s.claimed >= DAILY_DAYS && !claimedToday) return { cycle: s.cycle + 1, claimed: 0, claimedToday };
    return { cycle: s.cycle, claimed: s.claimed, claimedToday };
  }

  status(): DailyRewardsStatus {
    const v = this.view(this.state());
    const canClaim = !v.claimedToday && v.claimed < DAILY_DAYS;
    const days = Array.from({ length: DAILY_DAYS }, (_, i): DayState => (i < v.claimed ? "claimed" : i === v.claimed && canClaim ? "today" : "locked"));
    return { days, canClaim, nextDay: Math.min(v.claimed + 1, DAILY_DAYS) };
  }

  async claim(): Promise<DailyClaimResult> {
    const s = this.state(), v = this.view(s);
    if (v.claimedToday || v.claimed >= DAILY_DAYS) return { ok: false, reason: "not_ready" };
    const day = v.claimed + 1, reward = this.config.days[day - 1]!;
    const now = this.clock.now();
    const res = await this.economy.apply({ id: `daily-reward:${v.cycle}:${day}`, playerId: this.playerId, coinsDelta: reward.coins, diamondsDelta: reward.diamonds, cupsDelta: 0, reason: `daily-rewards:day-${day}`, at: now });
    // "duplicate" = this very claim was already paid before a reload cut the save short: do not pay again, just move on
    if (!res.ok && res.reason !== "duplicate") return { ok: false, reason: "wallet" };
    this.store.save({ cycle: v.cycle, claimed: day, lastClaimDay: calendarDay(now) });
    return { ok: true, day, coins: res.ok ? reward.coins : 0, diamonds: res.ok ? reward.diamonds : 0 };
  }
}
