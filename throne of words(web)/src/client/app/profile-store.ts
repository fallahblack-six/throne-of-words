import { toAvatarId, type AvatarId } from "../../shared/player/avatar";

export const AVATAR_KEY = "tow.avatar";

/** The avatar saved in the player's profile (the future profile screen writes this key). */
export const loadAvatar = (storage: Pick<Storage, "getItem">): AvatarId => {
  try { return toAvatarId(storage.getItem(AVATAR_KEY)); } catch { return toAvatarId(null); }
};
