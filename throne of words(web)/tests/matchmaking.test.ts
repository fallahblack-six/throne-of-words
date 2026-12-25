import { describe, expect, it } from "vitest";
import { searchOpponent, type Rpc } from "../src/client/app/matchmaking";

describe("online search", () => {
  it("cancel waits for the request in flight, then leaves the queue", async () => {
    const calls: string[] = [];
    let answer!: () => void;
    const rpc: Rpc = (fn) => {
      calls.push(fn);
      return fn === "cancel_search" ? Promise.resolve({ data: null, error: null })
        : new Promise((r) => { answer = () => r({ data: { status: "found" }, error: null }); });
    };
    let found = false;
    const cancel = searchOpponent(rpc, 1, () => { found = true; }, () => {}, "en");
    const done = cancel();
    expect(calls).toEqual(["find_match"]);
    answer();
    await done;
    expect(calls).toEqual(["find_match", "cancel_search"]);
    expect(found).toBe(false);
  });
});
