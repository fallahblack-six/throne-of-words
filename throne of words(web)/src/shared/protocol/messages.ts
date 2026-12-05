import type { RoomId } from "../rooms/room-catalog";

/** Bump when the wire format changes incompatibly. */
export const PROTOCOL_VERSION = 1;

export type ClientMessage =
  | { readonly v: typeof PROTOCOL_VERSION; readonly type: "join_room"; readonly roomId: RoomId }
  | { readonly v: typeof PROTOCOL_VERSION; readonly type: "submit_action"; readonly matchId: string; readonly action: unknown };

export type ServerMessage =
  | { readonly v: typeof PROTOCOL_VERSION; readonly type: "state_update"; readonly matchId: string; readonly state: unknown }
  | { readonly v: typeof PROTOCOL_VERSION; readonly type: "error"; readonly code: string; readonly message: string };

/** Client-side transport port (WebSocket or other). The browser never decides outcomes. */
export interface GameTransport {
  connect(): Promise<void>;
  send(message: ClientMessage): void;
  onMessage(handler: (message: ServerMessage) => void): () => void;
  close(): void;
}
