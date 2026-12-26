import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { errorKey } from "../src/client/app/friends";
import { FRIENDS_TEXT } from "../src/client/ui/friends-strings";

describe("friends", () => {
  it("has every text in both languages", () => {
    const keys = (o: object): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? keys(v).map((s) => `${k}.${s}`) : [k])).sort();
    expect(keys(FRIENDS_TEXT.fa)).toEqual(keys(FRIENDS_TEXT.en));
  });
  it("maps server errors to messages", () => {
    expect(errorKey("not_signed_in")).toBe("signedOut");
    expect(errorKey("Could not find the function public.friends_state")).toBe("setup");
    expect(errorKey("insufficient_funds")).toBe("funds");
  });
  it("closes the friend tables to browsers", () => {
    const sql = readFileSync(new URL("../supabase/migrations/0008_friends.sql", import.meta.url), "utf8");
    for (const t of ["friend_presence", "friendships", "friend_requests", "friend_invites"]) expect(sql).toContain(`alter table public.${t} enable row level security`);
    expect(sql).not.toMatch(/grant (select|insert|update|delete)/);
  });
});
