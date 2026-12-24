import { describe, expect, it } from "vitest";
import { mergeProfile } from "../src/shared/player/merge";

const local = { name: "Ali", avatar: "king" }, none = { name: null, avatar: null }, server = { name: "Sara", avatar: "queen" };

describe("profile merge", () => {
  it("never gives another account the previous one's name or avatar", () => {
    expect(mergeProfile("a", "b", local, none)).toEqual(none);
    expect(mergeProfile("a", "b", local, server)).toEqual(server);
  });
  it("first link: server wins, a new account gets the guest's choices", () => {
    expect(mergeProfile(null, "b", local, server)).toEqual(server);
    expect(mergeProfile(null, "b", local, none)).toEqual(local);
  });
  it("same account: keeps the newly picked avatar", () => expect(mergeProfile("b", "b", local, server)).toEqual({ name: "Sara", avatar: "king" }));
});
