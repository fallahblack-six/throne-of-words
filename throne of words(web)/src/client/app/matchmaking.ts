import { BACKEND_CONFIGURED, supabase } from "./supabase";

export interface Opponent { readonly name: string | null; readonly avatar: string | null; readonly player_code: string }
export type Found = { readonly match_id: string; readonly opponent: Opponent };
export type SearchError = "signedOut" | "funds" | "network";
export type Rpc = (fn: "find_match" | "cancel_search" | "ready_match" | "play_match", args?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;

export const serverRpc: Rpc = async (fn, args) => {
  if (!BACKEND_CONFIGURED) return { data: null, error: { message: "unavailable" } };
  const db = await supabase();
  return await db.rpc(fn, args);
};

/** Polls the server until an opponent is found (the poll is also the heartbeat). Returns cancel(). */
export function searchOpponent(rpc: Rpc, room: number, onFound: (f: Found) => void, onError: (e: SearchError) => void, lang: string, everyMs = 3000): () => Promise<void> {
  let stopped = false, timer: ReturnType<typeof setTimeout> | undefined, flying = Promise.resolve();
  const poll = async (): Promise<void> => {
    let res: Awaited<ReturnType<Rpc>>;
    try { res = await rpc("find_match", { p_room: room, p_lang: lang }); } catch { res = { data: null, error: { message: "network" } }; }
    if (stopped) return;
    if (res.error) {
      const m = res.error.message;
      // permission denied = the call was made without a session
      if (m.includes("not_signed_in") || m.includes("permission denied")) return onError("signedOut");
      if (m.includes("insufficient")) return onError("funds");
      onError("network"); // keep waiting until the player cancels
    } else if ((res.data as { status?: string }).status !== "searching") return onFound(res.data as Found);
    timer = setTimeout(run, everyMs);
  };
  const run = (): void => { flying = poll(); };
  run();
  return async () => {
    stopped = true;
    clearTimeout(timer);
    await flying; // a request still on its way must not put the player back in the queue
    try { await rpc("cancel_search"); } catch { /* the server drops silent players after 15 s */ }
  };
}
