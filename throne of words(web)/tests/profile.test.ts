import { describe, expect, it } from "vitest";
import { playerCode, saveName } from "../src/client/app/identity-store";
import { loadName } from "../src/client/app/leaderboard-store";
import { checkName } from "../src/shared/player/identity";
import { PROFILE_TEXT } from "../src/client/ui/profile-strings";

const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };

describe("profile", () => {
  it("validates names", () => {
    expect(checkName("  علی  رضا ")).toEqual({ ok: true, name: "علی رضا" });
    for (const bad of ["ab", "a".repeat(17), "12345", "<b>x</b>"]) expect(checkName(bad).ok).toBe(false);
  });
  it("keeps name and id after reload; renaming never changes the id", () => {
    const s = memory(), id = playerCode(s);
    saveName(s, "PersianMaster");
    expect(saveName(s, "x").ok).toBe(false);
    expect(loadName(s)).toBe("PersianMaster");
    expect(playerCode(s)).toBe(id);
  });
  it("has both languages", () => expect(Object.keys(PROFILE_TEXT.en)).toEqual(Object.keys(PROFILE_TEXT.fa)));
});
