import { periodStart, type CalendarConfig, type LeaderboardSource } from "../../shared/leaderboard";
import { BACKEND_CONFIGURED, supabase } from "./supabase";

interface Row { is_me: boolean; name: string | null; player_code: string; cups: number; rank: number }

/** The shared table; `null` when signed out or unreachable. */
export const remoteLeaderboard = (playerId: string, calendar: CalendarConfig, now: () => number): LeaderboardSource => ({
  fetch: async (period) => {
    if (!BACKEND_CONFIGURED) return null;
    const db = await supabase();
    // "week" is the last 7 days, so the table does not empty itself every Saturday
    const from = period === "week" ? now() - 7 * 86_400_000 : periodStart(period, now(), calendar);
    const since = period === "all" ? null : new Date(from).toISOString();
    const { data, error } = await db.rpc("leaderboard", { p_since: since });
    if (error) return null;
    return (data as Row[]).map((r) => ({ playerId: r.is_me ? playerId : r.player_code, name: r.name ?? r.player_code, cups: r.cups, rank: r.rank }));
  },
});
