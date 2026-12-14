import { AVATAR_IDS, toAvatarId, type AvatarId } from "../../shared/player/avatar";

export const AVATAR_KEY = "tow.avatar";

/** The avatar saved in the player's profile (written by the avatar screen). */
export const loadAvatar = (storage: Pick<Storage, "getItem">): AvatarId => {
  try { return toAvatarId(storage.getItem(AVATAR_KEY)); } catch { return toAvatarId(null); }
};

export const OWNED_KEY = "tow.avatars.owned";

export const loadOwned = (storage: Pick<Storage, "getItem">): AvatarId[] => {
  try {
    const v: unknown = JSON.parse(storage.getItem(OWNED_KEY) ?? "[]");
    return Array.isArray(v) ? AVATAR_IDS.filter((id) => v.includes(id)) : [];
  } catch { return []; }
};
export const saveOwned = (storage: Pick<Storage, "getItem" | "setItem">, id: AvatarId): void => {
  try { storage.setItem(OWNED_KEY, JSON.stringify([...new Set([...loadOwned(storage), id])])); } catch { /* ignore */ }
};
export const saveAvatar = (storage: Pick<Storage, "setItem">, id: AvatarId): void => {
  try { storage.setItem(AVATAR_KEY, id); } catch { /* ignore */ }
};
