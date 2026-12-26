import { BACKEND_CONFIGURED, supabase } from "./supabase";
import type { Found } from "./matchmaking";
import type { FriendsMessage } from "../ui/friends-strings";

export interface Friend { readonly id: string; readonly name: string | null; readonly avatar: string | null; readonly code: string; readonly online: boolean }
export type Request = Friend & { readonly request: string };
export type Hit = Friend & { readonly relation: "none" | "self" | "friend" | "sent" | "received" };
export type Match = Found & { readonly status: string };
export interface Ping {
  readonly incoming: { readonly id: string; readonly room: number; readonly lang: string; readonly from: Friend } | null;
  readonly outgoing: { readonly id: string; readonly status: string; readonly to: Friend; readonly match: Match | null } | null;
}
export type State = Ping & { readonly friends: Friend[]; readonly received: Request[]; readonly sent: Request[]; readonly total: number; readonly page: number; readonly pages: number };

export function errorKey(message: string): FriendsMessage {
  const has = (s: string): boolean => message.includes(s);
  if (has("not_signed_in") || has("permission denied")) return "signedOut";
  if (has("Could not find the function")) return "setup";
  if (has("insufficient")) return "funds";
  if (has("offline")) return "offline";
  if (has("busy")) return "busy";
  if (has("language")) return "language";
  if (has("too_many")) return "limit";
  if (has("no_request") || has("no_invite") || has("not_friend")) return "expired";
  return "network";
}

/** Every call goes through a server function; the tables themselves are closed to browsers. Throws a message key. */
export async function friendsRpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  if (!BACKEND_CONFIGURED) throw "network" satisfies FriendsMessage;
  let res: { data: unknown; error: { message: string } | null };
  try {
    const db = await supabase();
    if (!(await db.auth.getSession()).data.session) throw new Error("not_signed_in");
    res = await db.rpc(fn, args);
  } catch (e) { throw errorKey(String(e)); }
  if (res.error) throw errorKey(res.error.message);
  return res.data as T;
}

/** Keeps the player "online" while the game is open and reports invites. Silent when signed out. */
export function watchFriends(onPing: (p: Ping) => void, everyMs = 8000): void {
  const tick = async (): Promise<void> => {
    try { if (document.visibilityState === "visible") onPing(await friendsRpc<Ping>("friends_ping")); } catch { /* signed out, offline, or SQL not run */ }
    setTimeout(() => void tick(), everyMs);
  };
  void tick();
}
