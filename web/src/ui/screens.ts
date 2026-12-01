import type { StringKey } from "../i18n/strings";

export type ScreenId =
  | "menu" | "settings" | "online" | "offline" | "daily" | "minigame"
  | "shop" | "vip" | "profile" | "friends" | "rewards" | "wheel" | "locked";

/** Sections whose rules are not specified yet: shown as placeholders with the planned phase. */
export const PLACEHOLDER_SCREENS: Record<Exclude<ScreenId, "menu" | "settings">, { title: StringKey; phase: number }> = {
  offline: { title: "offlineMode", phase: 3 },
  online: { title: "onlineRace", phase: 5 },
  daily: { title: "dailyChallenge", phase: 6 },
  minigame: { title: "dailyMiniGame", phase: 6 },
  shop: { title: "shop", phase: 6 },
  vip: { title: "vip", phase: 6 },
  profile: { title: "profile", phase: 6 },
  friends: { title: "friends", phase: 6 },
  rewards: { title: "rewards", phase: 6 },
  wheel: { title: "wheelHouse", phase: 6 },
  locked: { title: "lockedWords", phase: 6 },
};
