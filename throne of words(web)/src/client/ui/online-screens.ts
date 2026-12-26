import config from "../../../data/config/online.json";
import { toAvatarId, type AvatarId } from "../../shared/player/avatar";
import type { LanguageCode } from "../../shared/vocabulary";
import { searchOpponent, serverRpc, type Found } from "../app/matchmaking";
import { avatarUrl } from "./avatar-art";
import { el } from "./dom";
import { buildOnlineMatch, type State } from "./online-match";
import { buildOnlineResult } from "./online-result";
import { syncProfile } from "../app/supabase";
import { ONLINE_TEXT } from "./online-strings";
import { NAME_KEY } from "../app/leaderboard-store";
import { pos, type Rect } from "./layout";


export interface OnlineActions {
  readonly lang: LanguageCode; readonly avatar: AvatarId;
  readonly wallet: { readonly coins: number; readonly diamonds: number; readonly cups: number };
  readonly onBack: () => void;
  /** A match already made by a friend invite: opens on VS instead of the rooms. */
  readonly invited?: Found & { readonly status: string };
}

const rect = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const at = (r: Rect): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";");
const plate = (r: Rect, text: string, size = 2): HTMLElement =>
  el("div", { class: "on-plate", style: `${at(r)};font-size:${size}cqw` }, text);
const face = (id: string, r: Rect): HTMLElement => el("img", { class: "pf-face", src: avatarUrl(id as AvatarId, true), alt: "", style: at(r) });
const art = (name: string): string => new URL(`${import.meta.env.BASE_URL}assets/online/${name}.webp`, document.baseURI).href;

/** Rooms -> searching -> VS, inside one root. dispose() leaves the queue. */
export function buildOnline(a: OnlineActions): { root: HTMLElement; dispose: () => void } {
  const t = ONLINE_TEXT[a.lang === "fa" ? "fa" : "en"];
  const root = el("div", { class: "dk" });
  let cancel: (() => Promise<void>) | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined, leaveMatch: (() => void) | null = null;
  const stop = (): void => { clearTimeout(timer); timer = undefined; leaveMatch?.(); leaveMatch = null; void cancel?.(); cancel = null; };
  const hot = (label: string, r: Rect, onclick: () => void): HTMLElement =>
    el("button", { class: "hot hot-join", style: at(r), "aria-label": label, title: label, onclick });
  const show = (bg: string, ...nodes: HTMLElement[]): void => {
    root.setAttribute("style", `--bg:url(${art(bg)})`);
    root.replaceChildren(el("div", { class: "stage" }, ...nodes));
  };

  const rooms = (message = ""): void => {
    stop();
    show(a.lang === "fa" ? "rooms-fa" : "rooms", ...(a.lang === "fa" ? faLabels() : []), hot(t.back, rect(30, 22, 260, 92), a.onBack),
      plate(rect(1210, 38, 1284, 74), String(a.wallet.coins)), plate(rect(1412, 38, 1458, 74), String(a.wallet.diamonds)),
      plate(rect(1586, 38, 1642, 74), String(a.wallet.cups)),
      ...[82, 405, 724, 1042, 1365].map((x, i) => hot(`${t.join} ${i + 1}`, rect(x, 718, x + 228, 796), () => search(config.rooms[i]!.room))),
      ...(message ? [plate(rect(486, 840, 1186, 912), message)] : []));
  };

  /** Persian words for the rooms art, written where the English ones were painted. */
  const faLabels = (): HTMLElement[] => {
    const word = (cx: number, y0: number, y1: number, half: number, value: string, size: number): HTMLElement => {
      const n = plate(rect(cx - half, y0, cx + half, y1), value, size); n.setAttribute("dir", "rtl"); return n;
    };
    return [word(172, 34, 76, 60, t.back, 2), word(867, 150, 204, 160, t.roomsTitle, 2.8),
      ...[195, 519, 837, 1156, 1479].flatMap((x, i) => {
        const r = config.rooms[i]!, goal = r.cards ? `${r.cards.toLocaleString("fa-IR")} ${t.cards}` : t.minute;
        const prize = word(x, 612, 647, 80, t.prize, 1.7);
        prize.style.color = "#ffe14a";
        return [word(x, 304, 346, 100, `${t.room} ${(i + 1).toLocaleString("fa-IR")}`, 2), word(x, 502, 538, 100, goal, 1.7), prize, word(x, 732, 776, 80, t.joinShort, 2.1)];
      })];
  };

  const search = (room: number): void => {
    const status = plate(rect(1130, 388, 1438, 448), t.searching);
    vs(status, el("div", { class: "on-spin", style: `position:absolute;${at(rect(1220, 230, 1340, 350))}` }),
      plate(rect(760, 808, 1000, 866), t.cancel, 2.4), hot(t.cancel, rect(600, 798, 1086, 912), () => rooms()));
    cancel = searchOpponent(serverRpc, room, (x) => ((x as Found & { status: string }).status === "active" ? play(x) : versus(x)), (e) => {
      if (e === "network") status.textContent = t.network; else rooms(t[e]);
    }, a.lang === "fa" ? "fa" : "en");
  };

  const play = (f: Found): void => {
    clearTimeout(timer); timer = undefined; cancel = null;
    const name = localStorage.getItem(NAME_KEY) ?? t.you;
    const done = (x: State): void => {
      void syncProfile();
      if (!x.result) return rooms(t.cancelled);
      const r = buildOnlineResult({ matchId: f.match_id, onRematch: (m) => { leaveMatch = null; versus(m); void ready(m); }, result: x.result, mine: x.mine, theirs: x.theirs, fee: config.rooms[x.room - 1]!.fee, t, fa: a.lang === "fa",
        me: { name, avatar: a.avatar }, them: { name: f.opponent.name ?? f.opponent.player_code, avatar: toAvatarId(f.opponent.avatar) }, onMenu: a.onBack });
      leaveMatch = r.dispose;
      root.replaceChildren(r.root);
    };
    const m = buildOnlineMatch({ rpc: serverRpc, found: f, t, name, avatar: a.avatar, onDone: done });
    leaveMatch = m.dispose;
    show("match", ...m.nodes);
  };

  const ready = async (f: Found): Promise<void> => {
    const label = [...root.querySelectorAll(".on-plate")].find((n) => n.textContent === t.start);
    if (label) label.textContent = t.waiting;
    const ask = async (): Promise<void> => {
      let status: string | undefined;
      try { status = ((await serverRpc("ready_match", { p_match: f.match_id })).data as { status?: string } | null)?.status; } catch { /* retried */ }
      if (!timer) return; // the player left this screen
      if (status === "active") play(f);
      else if (status === "cancelled") rooms(t.cancelled);
      else timer = setTimeout(() => void ask(), 1000);
    };
    timer = setTimeout(() => void ask(), 0);
  };

  /** One screen for searching and VS. Level is removed; wins are not on the server yet. */
  const vs = (...opponent: HTMLElement[]): void => {
    show("vs", hot(t.back, rect(28, 18, 245, 95), () => rooms()), hot(t.home, rect(1438, 18, 1648, 95), a.onBack),
      face(a.avatar, rect(312, 205, 482, 375)), plate(rect(245, 388, 548, 448), localStorage.getItem(NAME_KEY) ?? t.you),
      ...opponent);
    root.querySelector(".stage")?.classList.add("on-vs");
  };

  const versus = (f: Found): void => vs(face(toAvatarId(f.opponent.avatar), rect(1195, 205, 1365, 375)),
    plate(rect(1130, 388, 1438, 448), f.opponent.name ?? `${t.player} ${f.opponent.player_code}`),
    plate(rect(760, 808, 1000, 866), t.start, 2.4),
    hot(t.start, rect(600, 798, 1086, 912), () => { if (!timer) void ready(f); }));

  if (a.invited) versus(a.invited); else rooms();
  return { root, dispose: stop };
}
