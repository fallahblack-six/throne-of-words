import type { Clock } from "../engine/types";
import type { EconomyService } from "../economy";
import type { FreeCoinsConfig } from "./config";

/** What must survive a reload: when the last free coin was taken and how many ads that turn already used. */
export interface FreeCoinsState { readonly lastClaimAt: number | null; readonly adsUsed: number }
export interface FreeCoinsStore { load(): FreeCoinsState | null; save(s: FreeCoinsState): void }

export interface FreeCoinsStatus {
  readonly canClaim: boolean;
  /** Milliseconds until the next free coin (0 when it can be claimed now). */
  readonly remainingMs: number;
  /** Ads left in this turn, as shown to the player (a fresh turn shows the full count). */
  readonly adsLeft: number;
  /** The ads button works only after the free claim of this turn and while ads are left. */
  readonly adsEnabled: boolean;
}
export type ClaimResult = { readonly ok: true; readonly coins: number } | { readonly ok: false; readonly reason: "not_ready" | "not_configured" | "wallet" };
export type AdRewardResult = { readonly ok: true; readonly coins: number } | { readonly ok: false; readonly reason: "claim_first" | "no_ads_left" | "not_configured" | "wallet" };

const EMPTY: FreeCoinsState = { lastClaimAt: null, adsUsed: 0 };

/**
 * Free Coins rules: one free claim every cooldown, then up to `maxAds` ads until the next turn.
 * Every coin goes through the ONE wallet (EconomyService) with a deterministic transaction id, so a repeated or
 * interrupted claim can never pay twice.
 */
export class FreeCoinsService {
  constructor(
    private readonly config: FreeCoinsConfig,
    private readonly store: FreeCoinsStore,
    private readonly economy: EconomyService,
    private readonly playerId: string,
    private readonly clock: Clock,
  ) {}

  private state(): FreeCoinsState {
    const s = this.store.load();
    if (!s) return EMPTY;
    const last = typeof s.lastClaimAt === "number" && Number.isFinite(s.lastClaimAt) ? s.lastClaimAt : null;
    const used = Number.isInteger(s.adsUsed) ? Math.min(Math.max(0, s.adsUsed), this.config.maxAds) : 0;
    return { lastClaimAt: last, adsUsed: used };
  }

  private remaining(s: FreeCoinsState): number {
    if (s.lastClaimAt === null) return 0;
    // a clock set backwards can never make the wait longer than one cooldown
    return Math.min(this.config.cooldownMs, Math.max(0, s.lastClaimAt + this.config.cooldownMs - this.clock.now()));
  }

  status(): FreeCoinsStatus {
    const s = this.state(), remainingMs = this.remaining(s), canClaim = remainingMs === 0;
    return { canClaim, remainingMs, adsLeft: canClaim ? this.config.maxAds : this.config.maxAds - s.adsUsed, adsEnabled: !canClaim && s.adsUsed < this.config.maxAds };
  }

  async claim(): Promise<ClaimResult> {
    const s = this.state();
    if (this.remaining(s) > 0) return { ok: false, reason: "not_ready" };
    const coins = this.config.claimCoins;
    if (coins === null) return { ok: false, reason: "not_configured" };
    const now = this.clock.now();
    const res = await this.economy.apply({ id: `free-coin:${s.lastClaimAt ?? 0}`, playerId: this.playerId, coinsDelta: coins, diamondsDelta: 0, cupsDelta: 0, reason: "free-coins:claim", at: now });
    // "duplicate" = this very claim was already paid before a reload cut the save short: do not pay again, just move on
    if (!res.ok && res.reason !== "duplicate") return { ok: false, reason: "wallet" };
    this.store.save({ lastClaimAt: now, adsUsed: 0 });
    return { ok: true, coins: res.ok ? coins : 0 };
  }

  /** Call ONLY after a real ad provider reported that the ad was watched to the end. */
  async rewardAd(): Promise<AdRewardResult> {
    const s = this.state();
    if (this.remaining(s) === 0) return { ok: false, reason: "claim_first" };
    if (s.adsUsed >= this.config.maxAds) return { ok: false, reason: "no_ads_left" };
    const coins = this.config.adCoins;
    if (coins === null) return { ok: false, reason: "not_configured" };
    const res = await this.economy.apply({ id: `free-ad:${s.lastClaimAt}:${s.adsUsed + 1}`, playerId: this.playerId, coinsDelta: coins, diamondsDelta: 0, cupsDelta: 0, reason: "free-coins:ad", at: this.clock.now() });
    if (!res.ok && res.reason !== "duplicate") return { ok: false, reason: "wallet" };
    this.store.save({ lastClaimAt: s.lastClaimAt, adsUsed: s.adsUsed + 1 });
    return { ok: true, coins: res.ok ? coins : 0 };
  }
}
