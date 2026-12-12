/** Avatars a player can have. A new one needs: result/avatar-<id>-{win,lose}.webp and result/portrait-<id>-{win,lose}.webp. */
export const AVATAR_IDS = ["king"] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];
export const DEFAULT_AVATAR: AvatarId = "king";

export const toAvatarId = (v: unknown): AvatarId => (AVATAR_IDS.includes(v as AvatarId) ? (v as AvatarId) : DEFAULT_AVATAR);
