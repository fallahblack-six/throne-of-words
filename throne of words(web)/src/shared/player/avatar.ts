/** Avatars a player can have. Each needs avatars/<id>.webp (full body) and avatars/<id>-face.webp. */
export const AVATAR_IDS = [
  "king", "sorceress", "archer", "knight", "queen", "alchemist", "chef", "pirate", "hunter", "wizard", "warrior", "spearman", "assassin", "fencer", "bunny", "lumberjack", "witch", "claws", "dancer", "hammer", "boy", "champion", "scholar", "sage", "whip", "prince", "emerald", "warlord", "adventurer", "scout",
] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];
export const DEFAULT_AVATAR: AvatarId = "king";

export const toAvatarId = (v: unknown): AvatarId => (AVATAR_IDS.includes(v as AvatarId) ? (v as AvatarId) : DEFAULT_AVATAR);
