import type { SupabaseClient } from "@supabase/supabase-js";
import { ID_KEY } from "./identity-store";
import { NAME_KEY } from "./leaderboard-store";
import { AVATAR_KEY } from "./profile-store";
import { ACCOUNT_KEY, remoteApply } from "./cloud-wallet";
import { GUEST, switchAccount } from "./account-data";
import { mergeProfile } from "../../shared/player/merge";

/** The account that last used this device. */
const OWNER_KEY = "tow.owner";

/** Public values (safe in a browser: the database is protected by RLS). Without them the game is local only. */
const env = import.meta.env as Record<string, string | undefined>;
const URL_ = env.VITE_SUPABASE_URL, KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const BACKEND_CONFIGURED = Boolean(URL_ && KEY);

let client: Promise<SupabaseClient> | null = null;
/** Loaded on first use only, so the game starts the same with or without internet. */
export function supabase(): Promise<SupabaseClient> {
  client ??= import("@supabase/supabase-js").then((m) => m.createClient(URL_!, KEY!));
  client.catch(() => { client = null; });
  return client;
}

/** Signed-in players: the server's name and id win; a name or avatar the server lacks is sent up. Never throws. */
export async function syncProfile(): Promise<void> {
  if (!BACKEND_CONFIGURED) return;
  try {
    const db = await supabase();
    const user = (await db.auth.getSession()).data.session?.user;
    if (!user) return;
    if (switchAccount(localStorage, user.id)) { window.location.reload(); return; }
    const { data } = await db.from("profiles").select("player_code,name,avatar").eq("id", user.id).single();
    if (!data) return;
    const next = mergeProfile(localStorage.getItem(OWNER_KEY), user.id,
      { name: localStorage.getItem(NAME_KEY), avatar: localStorage.getItem(AVATAR_KEY) },
      { name: data.name as string | null, avatar: data.avatar as string | null });
    localStorage.setItem(OWNER_KEY, user.id);
    localStorage.setItem(ID_KEY, data.player_code as string);
    for (const [key, value] of [[NAME_KEY, next.name], [AVATAR_KEY, next.avatar]] as const) {
      if (value) localStorage.setItem(key, value); else localStorage.removeItem(key);
    }
    if (next.name !== data.name || next.avatar !== data.avatar) await db.from("profiles").update(next).eq("id", user.id);
    // Server wallet only if the test function really answers; otherwise the device wallet stays in use.
    const hello = await remoteApply({ id: "hello", coinsDelta: 0, diamondsDelta: 0, reason: "sync" });
    if ("balance" in hello) {
      localStorage.setItem(ACCOUNT_KEY, user.id);
      window.dispatchEvent(new CustomEvent("tow:wallet", { detail: hello.balance }));
    }
  } catch { /* offline: the local profile keeps working */ }
}

/** Sends a new name or avatar; silently skipped when signed out or offline. */
export async function pushProfile(patch: { name?: string; avatar?: string }): Promise<void> {
  if (!BACKEND_CONFIGURED) return;
  try {
    const db = await supabase();
    const user = (await db.auth.getSession()).data.session?.user;
    if (user) await db.from("profiles").update(patch).eq("id", user.id);
  } catch { /* offline: sent again at the next start */ }
}

export async function currentEmail(): Promise<string | null> {
  if (!BACKEND_CONFIGURED) return null;
  try { return (await (await supabase()).auth.getSession()).data.session?.user.email ?? null; } catch { return null; }
}

/** Saves the profile first, then ends the session on this device (works without internet too). */
export async function signOut(): Promise<boolean> {
  try {
    await syncProfile();
    if ((await (await supabase()).auth.signOut({ scope: "local" })).error) return false;
    localStorage.removeItem(ACCOUNT_KEY);
    if (switchAccount(localStorage, GUEST)) window.location.reload();
    else window.dispatchEvent(new CustomEvent("tow:wallet"));
    return true;
  } catch { return false; }
}
