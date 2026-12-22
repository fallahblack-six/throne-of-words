import { describe, expect, it } from "vitest";
import { localWordStore, WORDS_KEY } from "../src/client/app/wheel-store";
import { ROOM_IDS } from "../src/shared/rooms/room-catalog";
import { lastWeeklyClean, WordLockService } from "../src/shared/words/lock";
import { recordRoomWord, ROOM_LOCKS_WORDS } from "../src/shared/words/policy";

const H = 3_600_000, NOW = new Date(2026, 11, 22, 12).getTime();
const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const make = (st = memory(), id?: string, t = { now: NOW }) => ({ st, t, words: new WordLockService(localWordStore(st, id), () => t.now) });

describe("Word lock", () => {
  it("saves once per player and keeps players apart", () => {
    const a = make(), b = make(a.st, "player:other");
    expect(a.words.saveWord("آهو", "fa")).toBe(true);
    expect(a.words.saveWord("اهو", "fa")).toBe(false);
    b.words.saveWord("apple", "en");
    a.words.grant("all", "x"); a.words.use("all");
    expect([a.words.list().length, b.words.list().length]).toEqual([0, 1]);
  });
  it("keeps the record saved by the previous version", () => {
    const st = memory();
    st.setItem(WORDS_KEY, JSON.stringify({ words: [], pausedUntil: 0, stock: { h1: 2 } }));
    expect(make(st).words.stock("h1")).toBe(2);
  });
  it("blocks new words while paused, shows the types, then saves again", () => {
    const x = make();
    x.words.grant("h1", "a"); x.words.grant("h24", "b"); x.words.use("h1"); x.words.use("h24");
    const again = make(x.st, undefined, x.t).words;
    expect([again.pausedUntil(), again.activeKinds()]).toEqual([NOW + 25 * H, ["h1", "h24"]]);
    expect(recordRoomWord("duel", again, "apple", "en")).toBe("paused");
    x.t.now += 25 * H;
    expect(again.activeKinds()).toEqual([]);
    expect(recordRoomWord("duel", again, "apple", "en")).toBe("saved");
    expect(recordRoomWord("duel", again, "Apple", "en")).toBe("duplicate");
  });
  it("applies the rule of every room", () => {
    for (const room of ROOM_IDS) expect(recordRoomWord(room, make().words, "apple", "en")).toBe(ROOM_LOCKS_WORDS[room] ? "saved" : "exempt");
    expect(ROOM_LOCKS_WORDS.offline).toBe(false);
  });
  it("runs an overdue weekly clean-up once on the next visit", () => {
    const x = make();
    x.words.saveWord("apple", "en");
    x.t.now = lastWeeklyClean(NOW) + 15 * 24 * H;
    expect(x.words.list()).toEqual([]);
    x.words.saveWord("pear", "en");
    expect(make(x.st, undefined, x.t).words.list().length).toBe(1);
  });
});
