import { type RoomId, ROOM_IDS } from "./room-catalog";

/**
 * Per-room rules plug into the shared engine through this contract.
 * Until the owner approves a room's specification, its rules stay "pending" and
 * nothing may be invented: asking for pending rules fails loudly.
 */
export interface RoomRules {
  readonly roomId: RoomId;
  readonly specification: "pending" | "approved";
}

export class RulesNotSpecifiedError extends Error {
  constructor(public readonly roomId: RoomId) {
    super(`Rules for room "${roomId}" are not specified yet.`);
    this.name = "RulesNotSpecifiedError";
  }
}

const registry = new Map<RoomId, RoomRules>(
  ROOM_IDS.map((id) => [id, { roomId: id, specification: "pending" } as RoomRules]),
);

/** Registers approved rules for a room (called by the room's own module). */
export function registerRoomRules(rules: RoomRules): void {
  registry.set(rules.roomId, rules);
}

/** Returns approved rules, or throws RulesNotSpecifiedError. */
export function requireApprovedRules(roomId: RoomId): RoomRules {
  const rules = registry.get(roomId);
  if (!rules || rules.specification !== "approved") throw new RulesNotSpecifiedError(roomId);
  return rules;
}
