import { describe, expect, it } from "vitest";
import { GUEST, switchAccount } from "../src/client/app/account-data";

describe("per-account progress", () => {
  it("does not carry a used wheel quota to another account, and brings it back", () => {
    const m = new Map<string, string>([["tow.wheel.v2", "used"], ["tow.lang", "fa"]]);
    const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
    expect(switchAccount(s, "a")).toBe(false);
    expect(switchAccount(s, "b")).toBe(true);
    expect(s.getItem("tow.wheel.v2")).toBeNull();
    expect(s.getItem("tow.lang")).toBe("fa");
    switchAccount(s, GUEST);
    switchAccount(s, "a");
    expect(s.getItem("tow.wheel.v2")).toBe("used");
  });
});
