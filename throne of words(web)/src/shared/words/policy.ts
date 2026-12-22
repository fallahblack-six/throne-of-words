import type { RoomId } from "../rooms/room-catalog";
import type { WordLockService } from "./lock";

/** Does a room lock accepted words? Offline: no (owner rule). Daily Game: not decided, so nothing is saved. */
export const ROOM_LOCKS_WORDS: Record<RoomId, boolean> = {
  "offline": false, "online-2-players": true, "cup": true, "themed": true, "random": true,
  "penalty": true, "duel": true, "private-room": true, "daily-game": false, "world-cup": true,
};
export type RecordResult = "saved" | "exempt" | "paused" | "duplicate";
/** The single entry point for game modes: call it with each word the player had accepted. */
export function recordRoomWord(room: RoomId, words: WordLockService, word: string, lang: string): RecordResult {
  if (!ROOM_LOCKS_WORDS[room]) return "exempt";
  if (words.pausedUntil()) return "paused";
  return words.saveWord(word, lang) ? "saved" : "duplicate";
}
