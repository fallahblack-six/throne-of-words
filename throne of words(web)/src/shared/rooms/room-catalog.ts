/**
 * The ten fixed game rooms, in their fixed display order.
 * This file is the single source of truth for which rooms exist and how they are played.
 * It contains NO gameplay rules (scoring, rounds, economy values): those are not yet specified.
 */
export const ROOM_IDS = [
  "offline",
  "online-2-players",
  "cup",
  "themed",
  "random",
  "penalty",
  "duel",
  "private-room",
  "daily-game",
  "world-cup",
] as const;

export type RoomId = (typeof ROOM_IDS)[number];

/** "bot": played against a bot (Offline only). "online": real players, authoritative server. */
export type RoomPlayMode = "bot" | "online";

export interface RoomDescriptor {
  readonly id: RoomId;
  /** 1-based position in the fixed room order. */
  readonly order: number;
  readonly displayName: string;
  readonly playMode: RoomPlayMode;
}

export const ROOM_CATALOG: readonly RoomDescriptor[] = [
  { id: "offline", order: 1, displayName: "Offline", playMode: "bot" },
  { id: "online-2-players", order: 2, displayName: "Online 2 Players", playMode: "online" },
  { id: "cup", order: 3, displayName: "Cup", playMode: "online" },
  { id: "themed", order: 4, displayName: "Themed", playMode: "online" },
  { id: "random", order: 5, displayName: "Random", playMode: "online" },
  { id: "penalty", order: 6, displayName: "Penalty", playMode: "online" },
  { id: "duel", order: 7, displayName: "Duel", playMode: "online" },
  { id: "private-room", order: 8, displayName: "Private Room", playMode: "online" },
  { id: "daily-game", order: 9, displayName: "Daily Game", playMode: "online" },
  { id: "world-cup", order: 10, displayName: "World Cup", playMode: "online" },
];

export function getRoom(id: RoomId): RoomDescriptor {
  const room = ROOM_CATALOG.find((r) => r.id === id);
  if (!room) throw new Error(`Unknown room id: ${id}`);
  return room;
}
