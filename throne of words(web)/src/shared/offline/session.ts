import type { ActionResult, Clock, MatchEngine } from "../engine/types";
import type { OfflineBot, BotPlan } from "./bot";
import type { OfflineAction, OfflineMatchState } from "./types";

const at = (ms: number): Clock => ({ now: () => ms });

/**
 * Runs one match: owns the state, feeds the bot, and resolves time deterministically.
 * There are no timers inside: the host (UI loop or server) calls `advance()` regularly and
 * the session replays events at their logical times (bot answer time, card deadline),
 * so results do not depend on how often it is polled.
 */
export class OfflineMatchSession {
  private current: OfflineMatchState;
  private plan: BotPlan | null = null;

  constructor(
    private readonly engine: MatchEngine<OfflineMatchState, OfflineAction>,
    private readonly bot: OfflineBot,
    private readonly clock: Clock,
    humanId: string,
  ) {
    this.current = engine.createInitialState([humanId, bot.playerId], clock);
    this.replan();
  }

  private readonly observers: Array<(before: OfflineMatchState, after: OfflineMatchState) => void> = [];

  /** Calls `listener` after every action that was accepted (human, bot or time-out), with the state before and after. */
  observe(listener: (before: OfflineMatchState, after: OfflineMatchState) => void): void { this.observers.push(listener); }

  /** Pause after a bot answer before the next card starts, so the host can show the word. Card time is unaffected. */
  botRevealMs = 0;

  get state(): OfflineMatchState {
    return this.current;
  }

  /** Processes everything that became due up to `clock.now()`. */
  advance(): OfflineMatchState {
    for (let guard = 0; guard < 10_000 && this.current.phase === "playing"; guard++) {
      const s = this.current;
      const now = this.clock.now();
      const p = this.plan;
      if (p && p.round === s.round && p.atMs <= now && p.atMs < s.cardDeadline) {
        this.plan = null;
        this.apply(this.bot.playerId, { type: "submit_word", word: p.word, round: p.round }, p.atMs);
      } else if (now >= s.cardDeadline) {
        this.apply(s.humanId, { type: "tick" }, s.cardDeadline);
      } else break;
    }
    return this.current;
  }

  /** The human submits a word for the card they currently see (`round`). */
  submitHumanWord(word: string, round: number = this.current.round): ActionResult<OfflineMatchState> {
    this.advance();
    return this.apply(this.current.humanId, { type: "submit_word", word, round }, this.clock.now());
  }

  forfeit(): ActionResult<OfflineMatchState> {
    this.advance();
    return this.apply(this.current.humanId, { type: "forfeit" }, this.clock.now());
  }

  private apply(playerId: string, action: OfflineAction, atMs: number): ActionResult<OfflineMatchState> {
    const before = this.current.round;
    const prev = this.current;
    const result = this.engine.applyAction(this.current, playerId, action, at(atMs));
    if (result.ok) {
      this.current = result.state;
      if (this.current.round !== before) {
        if (playerId === this.bot.playerId && action.type === "submit_word") {
          const s = this.current;
          this.current = { ...s, cardStartedAt: s.cardStartedAt + this.botRevealMs, cardDeadline: s.cardDeadline + this.botRevealMs };
        }
        this.replan();
      }
      for (const l of this.observers) { try { l(prev, this.current); } catch { /* a listener must never break the match */ } }
    }
    return result;
  }

  private replan(): void {
    const s = this.current;
    this.plan = s.phase === "playing" ? this.bot.planForCard(s.card, s.round, s.cardStartedAt) : null;
  }
}
