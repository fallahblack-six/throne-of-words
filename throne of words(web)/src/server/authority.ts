import type { RoomId } from "../shared/rooms/room-catalog";
import type { ClientMessage, ServerMessage } from "../shared/protocol";

/**
 * Authoritative match service (server side). Phase 1: contract only, no implementation.
 * The server alone validates words, turns, time and the final result;
 * the browser only sends intents and renders what the server confirms.
 */
export interface AuthoritativeMatchService {
  /** Handles one message from a connected player and returns the messages to send back. */
  handle(playerId: string, roomId: RoomId | null, message: ClientMessage): Promise<readonly ServerMessage[]>;
}
