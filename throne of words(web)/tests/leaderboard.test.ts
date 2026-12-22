import { describe, expect, it } from "vitest";
import calendar from "../data/config/leaderboard.json";
import { createCupHistory, loadName, NAME_KEY } from "../src/client/app/leaderboard-store";
import { LocalEconomyService } from "../src/client/app/local-economy";
import { addCupEvents, cupTotals, NO_SERVER, periodStart, rankPlayers, type CupEvent } from "../src/shared/leaderboard";

const at = (iso: string): number => Date.parse(iso);
const NOW = at("2026-12-22T12:00:00+03:30"); // Tuesday
const ev = (id: string, playerId: string, cups: number, iso: string): CupEvent => ({ id, playerId, cups, at: at(iso) });
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const events = [
  ev("1", "a", 5, "2026-12-21T10:00:00+03:30"), // this week
  ev("2", "b", 5, "2026-12-19T00:00:00+03:30"), // Saturday 00:00: this week
  ev("3", "c", 9, "2026-12-18T23:59:59+03:30"), // last week, this month
  ev("4", "d", 20, "2026-11-30T23:59:59+03:30"), // last month
];
const table = (p: "week" | "month" | "all") => rankPlayers(cupTotals(events, p, NOW, calendar), (id) => id).map((r) => [r.playerId, r.cups, r.rank]);

describe("leaderboard", () => {
  it("week starts Saturday, month on the 1st", () => {
    expect(periodStart("week", NOW, calendar)).toBe(at("2026-12-19T00:00:00+03:30"));
    expect(periodStart("month", NOW, calendar)).toBe(at("2026-12-01T00:00:00+03:30"));
  });
  it("ranks each tab by cups earned, ties share a rank", () => {
    expect(table("week")).toEqual([["a", 5, 1], ["b", 5, 1]]);
    expect(table("month")).toEqual([["c", 9, 1], ["a", 5, 2], ["b", 5, 2]]);
    expect(table("all")).toEqual([["d", 20, 1], ["c", 9, 2], ["a", 5, 3], ["b", 5, 3]]);
  });
  it("counts one award once and ignores losses", () => {
    expect(addCupEvents(events, [events[0]!, { ...events[0]!, id: "x", cups: -5 }])).toHaveLength(4);
  });
  it("finds the current player below the top five and reads names live", () => {
    const totals = new Map([1, 2, 3, 4, 5, 6, 7].map((n) => [`p${n}`, 100 - n]));
    expect(rankPlayers(totals, (id) => (id === "p7" ? "new name" : id))[6]).toMatchObject({ rank: 7, name: "new name" });
    const s = mem(); s.setItem(NAME_KEY, "Ali"); expect(loadName(s)).toBe("Ali");
  });
  it("keeps history after spending, without duplicates, and never from Offline", async () => {
    const storage = mem(), wallet = new LocalEconomyService(storage, 0);
    const history = createCupHistory(wallet, storage);
    const tx = (id: string, cupsDelta: number, reason = "match") => wallet.apply({ id, playerId: "me", coinsDelta: 0, diamondsDelta: 0, cupsDelta, reason, at: NOW });
    await tx("w1", 3); await tx("w1", 3); await tx("spend", -2, "shop"); await tx("off", 4, "offline_win");
    createCupHistory(wallet, storage); // reload
    expect(cupTotals(history.events(), "all", NOW, calendar).get("me")).toBe(3);
  });
  it("shows no table without a server", async () => { expect(await NO_SERVER.fetch("week")).toBeNull(); });
});
