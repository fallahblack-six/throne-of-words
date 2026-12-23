import type { SupabaseClient } from "@supabase/supabase-js";
import { ID_KEY } from "./identity-store";
import { NAME_KEY } from "./leaderboard-store";
import { AVATAR_KEY } from "./profile-store";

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
    const { data } = await db.from("profiles").select("player_code,name").eq("id", user.id).single();
    if (!data) return;
    localStorage.setItem(ID_KEY, data.player_code as string);
    if (data.name) localStorage.setItem(NAME_KEY, data.name as string);
    const name = localStorage.getItem(NAME_KEY), avatar = localStorage.getItem(AVATAR_KEY);
    await db.from("profiles").update({ ...(name && { name }), ...(avatar && { avatar }) }).eq("id", user.id);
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
