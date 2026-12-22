/**
 * Leaderboard rules (pure): ranking is by cups EARNED only, never by the wallet balance.
 * A server runs the same functions over every player's events.
 */
export type Period = "week" | "month" | "all";
export const PERIODS: readonly Period[] = ["week", "month", "all"];

/** One valid cup award. `id` is the wallet transaction id: it counts once. */
export interface CupEvent { readonly id: string; readonly playerId: string; readonly cups: number; readonly at: number }
/** One calendar for every player, so all see the same week and month. */
export interface CalendarConfig { readonly utcOffsetMinutes: number; readonly weekStartsOn: number }
export interface RankedPlayer { readonly playerId: string; readonly name: string; readonly cups: number; readonly rank: number }

const DAY = 86_400_000;

/** First instant of the running week or month; 0 for all time. */
export function periodStart(period: Period, now: number, c: CalendarConfig): number {
  if (period === "all") return 0;
  const shift = c.utcOffsetMinutes * 60_000;
  const d = new Date(now + shift);
  if (period === "month") return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - shift;
  const back = (d.getUTCDay() - c.weekStartsOn + 7) % 7;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - back * DAY - shift;
}

/** Keeps positive whole awards, each id once. */
export function addCupEvents(list: readonly CupEvent[], more: readonly CupEvent[]): CupEvent[] {
  const seen = new Set(list.map((e) => e.id));
  const out = [...list];
  for (const e of more) {
    if (!e.id || !Number.isInteger(e.cups) || e.cups <= 0 || seen.has(e.id)) continue;
    seen.add(e.id); out.push(e);
  }
  return out;
}

export function cupTotals(events: readonly CupEvent[], period: Period, now: number, c: CalendarConfig): Map<string, number> {
  const from = periodStart(period, now, c);
  const totals = new Map<string, number>();
  for (const e of addCupEvents([], events)) if (e.at >= from && e.at <= now) totals.set(e.playerId, (totals.get(e.playerId) ?? 0) + e.cups);
  return totals;
}

/** Equal cups give an equal rank (1, 2, 2, 4). `nameOf` is read now, so a renamed profile shows its new name. */
export function rankPlayers(totals: ReadonlyMap<string, number>, nameOf: (playerId: string) => string): RankedPlayer[] {
  const sorted = [...totals].filter(([, cups]) => cups > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  let rank = 0;
  return sorted.map(([playerId, cups], i) => {
    if (i === 0 || cups !== sorted[i - 1]![1]) rank = i + 1;
    return { playerId, name: nameOf(playerId), cups, rank };
  });
}

/** The global table comes from the shared server only; `null` means there is no connection to one. */
export interface LeaderboardSource { fetch(period: Period): Promise<readonly RankedPlayer[] | null> }
export const NO_SERVER: LeaderboardSource = { fetch: async () => null };
