/** Each account keeps its own progress on this device (balances are already kept per account). Language and sound stay shared. */
export const PLAYER_KEYS = ["tow.wheel.v2", "tow.words.v1", "tow.freecoins.v1", "tow.dailyrewards.v1",
  "tow.achievements.v1", "tow.cupevents.v1", "tow.avatar", "tow.avatars.owned", "tow.name", "tow.playerid"] as const;
const HOLDER = "tow.data-owner";
export const GUEST = "guest";

/**
 * Parks the current player's data and brings back `who`'s. Returns true when the page must reload.
 * The first account seen after this change keeps the data already on the device.
 */
export function switchAccount(storage: Pick<Storage, "getItem" | "setItem" | "removeItem">, who: string): boolean {
  const current = storage.getItem(HOLDER);
  if (current === who) return false;
  if (current === null) { storage.setItem(HOLDER, who); return false; }
  const slot = (owner: string, key: string): string => `tow.acct.${owner}.${key}`;
  for (const key of PLAYER_KEYS) {
    const mine = storage.getItem(key), theirs = storage.getItem(slot(who, key));
    if (mine === null) storage.removeItem(slot(current, key)); else storage.setItem(slot(current, key), mine);
    if (theirs === null) storage.removeItem(key); else storage.setItem(key, theirs);
  }
  storage.removeItem("tow.account"); // the server wallet is linked again after sign-in
  storage.setItem(HOLDER, who);
  return true;
}
