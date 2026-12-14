import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createOfflineMatch } from "../src/shared/offline";
import { AVATAR_IDS, toAvatarId } from "../src/shared/player/avatar";
import { loadAvatar } from "../src/client/app/profile-store";
import { outcomeOf, resultLayers } from "../src/client/ui/result-screen";
import { FakeClock, tinyAnswer, tinyBank, tinyConfig } from "./helpers";

const match = () => createOfflineMatch({ config: tinyConfig(), language: "en", vocabulary: tinyBank(), humanId: "p1", seed: 1, clock: new FakeClock() });
const asset = (n: string) => existsSync(fileURLToPath(new URL(`../public/assets/result/${n}.webp`, import.meta.url)));

describe("Offline result screen", () => {
  it("takes the outcome from the real match", () => {
    const won = match();
    while (won.state.phase === "playing") won.submitHumanWord(tinyAnswer(won.state.card.letter));
    expect(outcomeOf(won.state)).toBe("win");
    const quit = match();
    quit.forfeit();
    expect(outcomeOf(quit.state)).toBe("lose");
    expect(outcomeOf({ ...won.state, result: { ...won.state.result!, winnerPlayerId: null } })).toBe("draw");
  });
  it("shows the saved avatar, and the default when nothing valid is saved", () => {
    expect(loadAvatar({ getItem: () => "king" })).toBe("king");
    expect(loadAvatar({ getItem: () => "unknown" })).toBe("king");
    expect(toAvatarId(null)).toBe("king");
  });
  it("every avatar, outcome and language has its art", () => {
    for (const a of ["king"] as const) for (const o of ["win", "lose", "draw"] as const) for (const l of ["fa", "en"] as const) {
      for (const n of resultLayers(o, a, l)) expect(asset(n), n).toBe(true);
      expect(asset(`portrait-${a}-${o === "lose" ? "lose" : "win"}`)).toBe(true);
    }
    expect(asset("portrait-bot")).toBe(true);
  });
});
