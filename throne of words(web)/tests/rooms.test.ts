import { describe, expect, it } from "vitest";
import { ROOM_CATALOG, ROOM_IDS } from "../src/shared/rooms/room-catalog";
import { RulesNotSpecifiedError, requireApprovedRules } from "../src/shared/rooms/room-rules";

describe("room catalog", () => {
  it("has exactly 10 rooms in the fixed order", () => {
    expect(ROOM_CATALOG.map((r) => r.displayName)).toEqual([
      "Offline", "Online 2 Players", "Cup", "Themed", "Random",
      "Penalty", "Duel", "Private Room", "Daily Game", "World Cup",
    ]);
    expect(ROOM_CATALOG.map((r) => r.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(new Set(ROOM_IDS).size).toBe(10);
  });

  it("only Offline is played against a bot; the other 9 are online", () => {
    const bots = ROOM_CATALOG.filter((r) => r.playMode === "bot");
    expect(bots.map((r) => r.id)).toEqual(["offline"]);
    expect(ROOM_CATALOG.filter((r) => r.playMode === "online")).toHaveLength(9);
  });
});

describe("room rules", () => {
  it("refuses to invent rules for unspecified rooms", () => {
    for (const id of ROOM_IDS) expect(() => requireApprovedRules(id)).toThrow(RulesNotSpecifiedError);
  });
});
