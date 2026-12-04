import type { StringKey } from "../i18n/strings";

/** The 10 approved rooms. Order is final (row by row in the 2-column menu) and must not change. */
export const ROOMS = [
  { id: "offline", label: "roomOffline", sub: "playVsBot" },
  { id: "online", label: "roomOnline" },
  { id: "cup", label: "roomCup" },
  { id: "themed", label: "roomThemed" },
  { id: "random", label: "roomRandom" },
  { id: "penalty", label: "roomPenalty" },
  { id: "duel", label: "roomDuel" },
  { id: "private", label: "roomPrivate" },
  { id: "daily", label: "roomDaily" },
  { id: "worldcup", label: "roomWorldCup" },
] as const satisfies readonly { id: string; label: StringKey; sub?: StringKey }[];

export type RoomId = (typeof ROOMS)[number]["id"];

export type ScreenId =
  | "menu" | "settings" | "language" | "sound" | "login" | "about" | "share" | "guide" | RoomId
  | "shop" | "friends" | "profile" | "howto" | "stats" | "achievements" | "exit";

/**
 * Screens whose rules are not specified yet: shown as honest placeholders (no fake gameplay).
 * `phase` is the planned development phase, or null when it has not been planned yet.
 */
export type RealScreenId = "menu" | "settings" | "language" | "sound" | "login" | "about" | "share" | "guide";

export const PLACEHOLDER_SCREENS: Record<Exclude<ScreenId, RealScreenId>, { title: StringKey; phase: number | null }> = {
  offline: { title: "roomOffline", phase: null },
  online: { title: "roomOnline", phase: null },
  cup: { title: "roomCup", phase: null },
  themed: { title: "roomThemed", phase: null },
  random: { title: "roomRandom", phase: null },
  penalty: { title: "roomPenalty", phase: null },
  duel: { title: "roomDuel", phase: null },
  private: { title: "roomPrivate", phase: null },
  daily: { title: "roomDaily", phase: null },
  worldcup: { title: "roomWorldCup", phase: null },
  shop: { title: "shop", phase: 6 },
  friends: { title: "friends", phase: 6 },
  profile: { title: "profile", phase: 6 },
  howto: { title: "howToPlay", phase: null },
  stats: { title: "statistics", phase: null },
  achievements: { title: "achievements", phase: null },
  exit: { title: "exit", phase: null },
};

const IDS = new Set<string>(["menu", "settings", "language", "sound", "login", "about", "share", "guide", ...Object.keys(PLACEHOLDER_SCREENS)]);

/** Each screen has its own address: #/cup, #/duel, #/settings ... (works on GitHub Pages, back button included). */
export const screenFromHash = (hash: string): ScreenId => {
  const id = hash.replace(/^#\/?/, "");
  return (IDS.has(id) && id !== "menu" ? id : "menu") as ScreenId;
};
export const hashFor = (s: ScreenId): string => (s === "menu" ? "" : `#/${s}`);
