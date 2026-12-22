import { checkName } from "../../shared/player/identity";
import { loadName, NAME_KEY } from "./leaderboard-store";

export const ID_KEY = "tow.playerid";
type Store = Pick<Storage, "getItem" | "setItem">;

/** Display id of this browser's player: made once, then never changed. Global uniqueness needs a server. */
export function playerCode(storage: Store, random: () => number = Math.random): string | null {
  try {
    const old = storage.getItem(ID_KEY);
    if (old && /^\d{8}$/.test(old)) return old;
    const id = String(10_000_000 + Math.floor(random() * 90_000_000));
    storage.setItem(ID_KEY, id);
    return id;
  } catch { return null; }
}

export function saveName(storage: Store, raw: string): ReturnType<typeof checkName> | { ok: false; error: "storage" } {
  const res = checkName(raw);
  if (!res.ok) return res;
  try { storage.setItem(NAME_KEY, res.name); } catch { return { ok: false, error: "storage" }; }
  return res;
}

/** The chosen name for any screen, or `fallback` when none is saved. */
export function displayName(fallback: string): string {
  try { return loadName(localStorage) ?? fallback; } catch { return fallback; }
}
