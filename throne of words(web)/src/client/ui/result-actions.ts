import { friendsRpc, type Match } from "../app/friends";
import { FRIENDS_TEXT } from "./friends-strings";
import { RESULT_ACTION_TEXT } from "./result-actions-strings";

interface Reply { readonly said: "ok" | "friend" | "sent" | null; readonly asked: boolean; readonly match: Match | null }

/** Like, dislike, add friend and rematch for one finished match. Polls so the other player's rematch is seen. */
export function resultActions(matchId: string, fa: boolean, say: (text: string) => void, onRematch: (m: Match) => void) {
  const lang = fa ? "fa" : "en", t = RESULT_ACTION_TEXT[lang], errors = FRIENDS_TEXT[lang].msg;
  let alive = true, wanted = 0, told = false, timer: ReturnType<typeof setTimeout> | undefined;
  const dispose = (): void => {
    if (!alive) return;
    alive = false; clearTimeout(timer);
    if (wanted) void friendsRpc("after_match", { p_match: matchId, p_action: "leave" }).catch(() => {});
  };
  const send = async (action: string): Promise<void> => {
    try {
      const r = await friendsRpc<Reply>("after_match", { p_match: matchId, p_action: action });
      if (!alive) return;
      if (r.match) { wanted = 0; dispose(); return onRematch(r.match); }
      if (action === "like" || action === "dislike") say(t[action]);
      if (r.said) say(errors[r.said]);
      if (action === "rematch") { wanted = Date.now(); say(t.waiting); }
      else if (wanted && Date.now() - wanted > 60_000) { wanted = 0; say(t.noAnswer); }
      else if (r.asked && !wanted && !told) { told = true; say(t.asked); }
    } catch (e) { if (alive && action !== "look") say(errors[e as keyof typeof errors] ?? errors.network); }
  };
  const poll = async (): Promise<void> => { await send("look"); if (alive) timer = setTimeout(() => void poll(), 2000); };
  void poll();
  return { send: (action: "like" | "dislike" | "friend" | "rematch") => void send(action), dispose };
}
