import { describe, expect, it } from "vitest";
import { OFFLINE_ECONOMY_RULE } from "../src/shared/economy";

describe("Offline economy rule", () => {
  it("charges an entry fee but never rewards coins or cups", () => {
    expect(OFFLINE_ECONOMY_RULE.chargesEntryFee).toBe(true);
    expect(OFFLINE_ECONOMY_RULE.rewardCoins).toBe(0);
    expect(OFFLINE_ECONOMY_RULE.rewardCups).toBe(0);
  });
});
