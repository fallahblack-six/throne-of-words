import type { GameTransport } from "../../shared/protocol";

/** Placeholder: the real WebSocket transport is implemented in the online phase. */
export function createDisconnectedTransport(): GameTransport {
  const fail = (): never => {
    throw new Error("Online transport is not implemented yet.");
  };
  return { connect: async () => fail(), send: fail, onMessage: fail, close: () => undefined };
}
