import type { Clock } from "../engine/types";
import type { EconomyService, Transaction } from "../economy";
import type { OfflineMatchState } from "../offline/types";
import { calendarDay } from "../dailyrewards/service";
import type { AchievementDef, AchievementsConfig, Metric } from "./config";

/** Lifetime counters, never reduced by spending. Every number comes from a real game event. */
export interface AchievementStats {
  readonly wins: number;
  readonly losses: number;
  readonly validWords: number;
  readonly coinsEarned: number;
  readonly diamondsEarned: number;
  readonly cupsEarned: number;
  readonly matchesPlayed: number;
  /** Number of different calendar days the player entered the game. */
  readonly loginDays: number;
  readonly lastLoginDay: string | null;
  /** Category ids the player has made a valid word in (each counted once). */
  readonly categoryIds: readonly string[];
}
export interface AchievementsState {
  readonly stats: AchievementStats;
  /** Tiers already received, per achievement id (tiers are received in order). */
  readonly claimed: Readonly<Record<string, number>>;
  /** True once the wallet history from before this feature has been added to the totals (done once). */
  readonly backfilled: boolean;
}
export interface AchievementsStore { load(): AchievementsState | null; save(s: AchievementsState): void }

export const EMPTY_STATS: AchievementStats = { wins: 0, losses: 0, validWords: 0, coinsEarned: 0, diamondsEarned: 0, cupsEarned: 0, matchesPlayed: 0, loginDays: 0, lastLoginDay: null, categoryIds: [] };
const EMPTY: AchievementsState = { stats: EMPTY_STATS, claimed: {}, backfilled: false };

export type AchievementCardState = "progress" | "ready" | "completed";
export interface AchievementView {
  readonly id: string;
  readonly metric: Metric;
  /** The real, uncapped total. */
  readonly progress: number;
  /** 0-based tier being worked on (the last one once everything is received). */
  readonly tierIndex: number;
  readonly tiersTotal: number;
  readonly tiersClaimed: number;
  readonly target: number;
  readonly coins: number;
  readonly diamonds: number;
  readonly state: AchievementCardState;
}
export type ClaimResult =
  | { readonly ok: true; readonly tier: number; readonly coins: number; readonly diamonds: number }
  | { readonly ok: false; readonly reason: "unknown" | "not_ready" | "all_received" | "wallet" };

const nat = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

function sanitize(raw: AchievementsState | null): AchievementsState {
  if (!raw || typeof raw !== "object") return EMPTY;
  const s = (raw.stats ?? {}) as Partial<AchievementStats>;
  const claimed: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw.claimed ?? {})) claimed[k] = nat(v);
  return {
    stats: {
      wins: nat(s.wins), losses: s.losses === undefined ? Math.max(0, nat(s.matchesPlayed) - nat(s.wins)) : nat(s.losses), validWords: nat(s.validWords), coinsEarned: nat(s.coinsEarned), diamondsEarned: nat(s.diamondsEarned),
      cupsEarned: nat(s.cupsEarned), matchesPlayed: nat(s.matchesPlayed), loginDays: nat(s.loginDays),
      lastLoginDay: typeof s.lastLoginDay === "string" ? s.lastLoginDay : null,
      categoryIds: Array.isArray(s.categoryIds) ? [...new Set(s.categoryIds.filter((c): c is string => typeof c === "string"))] : [],
    },
    claimed, backfilled: raw.backfilled === true,
  };
}

/** Current value of the statistic an achievement follows. */
export const metricValue = (st: AchievementStats, m: Metric): number => (m === "categories" ? st.categoryIds.length : st[m]);

/**
 * Achievements: progress is recorded from real events only (wallet credits, finished matches, accepted words, daily entry);
 * each of the four tiers is received once, by the player, through the ONE central wallet with a fixed transaction id.
 * State is read fresh from the store on every operation, so nothing here caches or overwrites another writer's progress.
 */
export class AchievementsService {
  private readonly inFlight = new Set<string>();

  constructor(
    private readonly config: AchievementsConfig,
    private readonly store: AchievementsStore,
    private readonly economy: EconomyService,
    private readonly playerId: string,
    private readonly clock: Clock,
  ) {}

  private load(): AchievementsState { return sanitize(this.store.load()); }
  private patch(f: (s: AchievementsState) => AchievementsState): void { this.store.save(f(this.load())); }
  private withStats(f: (st: AchievementStats) => AchievementStats): void { this.patch((s) => ({ ...s, stats: f(s.stats) })); }

  stats(): AchievementStats { return this.load().stats; }

  /** Wallet credit (coins, diamonds, cups). Spending never lowers a total. Call only for transactions that were really applied. */
  onTransaction(tx: Transaction): void {
    if (tx.playerId !== this.playerId) return;
    if (this.config.excludeReasonPrefixes.some((p) => tx.reason.startsWith(p))) return;
    const c = Math.max(0, tx.coinsDelta), d = Math.max(0, tx.diamondsDelta), u = Math.max(0, tx.cupsDelta);
    if (c + d + u === 0) return;
    this.withStats((st) => ({ ...st, coinsEarned: st.coinsEarned + c, diamondsEarned: st.diamondsEarned + d, cupsEarned: st.cupsEarned + u }));
  }

  /** Adds the credits already in the wallet history (before this feature existed) once. Must run before `onTransaction` is attached. */
  backfill(history: readonly Transaction[]): void {
    const s = this.load();
    if (s.backfilled) return;
    let st = s.stats;
    for (const tx of history) {
      if (tx.playerId !== this.playerId || this.config.excludeReasonPrefixes.some((p) => tx.reason.startsWith(p))) continue;
      st = { ...st, coinsEarned: st.coinsEarned + Math.max(0, tx.coinsDelta), diamondsEarned: st.diamondsEarned + Math.max(0, tx.diamondsDelta), cupsEarned: st.cupsEarned + Math.max(0, tx.cupsDelta) };
    }
    this.store.save({ ...s, stats: st, backfilled: true });
  }

  /** One entry per calendar day; repeats on the same day (or a clock set back) never add a day. */
  recordLogin(): void {
    const today = calendarDay(this.clock.now());
    const st = this.load().stats;
    if (st.lastLoginDay !== null && st.lastLoginDay >= today) return;
    this.withStats((x) => ({ ...x, loginDays: x.loginDays + 1, lastLoginDay: today }));
  }

  /** One step of an Offline match (after a successful action). Counts accepted words of the player, the category of each, and the finished match. */
  onMatchStep(before: OfflineMatchState, after: OfflineMatchState): void {
    const mine = after.rounds.slice(before.rounds.length).filter((r) => r.winnerId === after.humanId && !!r.word);
    const finished = before.phase === "playing" && after.phase === "finished" && after.result !== null;
    if (mine.length === 0 && !finished) return;
    this.withStats((st) => ({
      ...st,
      validWords: st.validWords + mine.length,
      categoryIds: [...new Set([...st.categoryIds, ...mine.map((r) => r.card.categoryId)])],
      matchesPlayed: st.matchesPlayed + (finished ? 1 : 0),
      wins: st.wins + (finished && after.result!.winnerPlayerId === after.humanId ? 1 : 0),
      losses: st.losses + (finished && after.result!.winnerPlayerId === after.botId ? 1 : 0),
    }));
  }

  private view(def: AchievementDef, s: AchievementsState): AchievementView {
    const progress = metricValue(s.stats, def.metric);
    const claimed = Math.min(s.claimed[def.id] ?? 0, def.tiers.length);
    const all = claimed >= def.tiers.length;
    const tierIndex = all ? def.tiers.length - 1 : claimed;
    const t = def.tiers[tierIndex]!;
    return { id: def.id, metric: def.metric, progress, tierIndex, tiersTotal: def.tiers.length, tiersClaimed: claimed, target: t.target, coins: t.coins, diamonds: t.diamonds,
      state: all ? "completed" : progress >= t.target ? "ready" : "progress" };
  }

  status(): AchievementView[] { const s = this.load(); return this.config.achievements.map((d) => this.view(d, s)); }

  async claim(id: string): Promise<ClaimResult> {
    const def = this.config.achievements.find((a) => a.id === id);
    if (!def) return { ok: false, reason: "unknown" };
    if (this.inFlight.has(id)) return { ok: false, reason: "not_ready" };
    this.inFlight.add(id);
    try {
      const v = this.view(def, this.load());
      if (v.state === "completed") return { ok: false, reason: "all_received" };
      if (v.state !== "ready") return { ok: false, reason: "not_ready" };
      const tier = v.tierIndex + 1;
      const res = await this.economy.apply({ id: `achievement:${id}:${tier}`, playerId: this.playerId, coinsDelta: v.coins, diamondsDelta: v.diamonds, cupsDelta: 0, reason: `achievement:${id}:tier-${tier}`, at: this.clock.now() });
      // "duplicate" = this very reward was already paid before a reload cut the save short: do not pay again, just mark it received
      if (!res.ok && res.reason !== "duplicate") return { ok: false, reason: "wallet" };
      // read again: paying the reward may itself have added to the totals, and that must not be overwritten
      this.patch((s) => ({ ...s, claimed: { ...s.claimed, [id]: Math.max(s.claimed[id] ?? 0, tier) } }));
      return { ok: true, tier, coins: res.ok ? v.coins : 0, diamonds: res.ok ? v.diamonds : 0 };
    } finally { this.inFlight.delete(id); }
  }
}
