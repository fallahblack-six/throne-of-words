import config from "../../../data/config/online.json";
import type { AvatarId } from "../../shared/player/avatar";
import type { LanguageCode } from "../../shared/vocabulary";
import { searchOpponent, serverRpc, type Found } from "../app/matchmaking";
import { avatarUrl } from "./avatar-art";
import { el } from "./dom";
import { ONLINE_TEXT } from "./online-strings";
import { NAME_KEY } from "../app/leaderboard-store";
import { pos, type Rect } from "./layout";


export interface OnlineActions {
  readonly lang: LanguageCode; readonly avatar: AvatarId;
  readonly wallet: { readonly coins: number; readonly diamonds: number; readonly cups: number };
  readonly onBack: () => void;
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
  const stop = (): void => { void cancel?.(); cancel = null; };
  const hot = (label: string, r: Rect, onclick: () => void): HTMLElement =>
    el("button", { class: "hot hot-join", style: at(r), "aria-label": label, title: label, onclick });
  const show = (bg: string, ...nodes: HTMLElement[]): void => {
    root.setAttribute("style", `--bg:url(${art(bg)})`);
    root.replaceChildren(el("div", { class: "stage" }, ...nodes));
  };

  const rooms = (message = ""): void => {
    stop();
    show("rooms", hot(t.back, rect(30, 22, 260, 92), a.onBack),
      plate(rect(1210, 38, 1284, 74), String(a.wallet.coins)), plate(rect(1412, 38, 1458, 74), String(a.wallet.diamonds)),
      plate(rect(1586, 38, 1642, 74), String(a.wallet.cups)),
      ...[82, 405, 724, 1042, 1365].map((x, i) => hot(`${t.join} ${i + 1}`, rect(x, 718, x + 228, 796), () => search(config.rooms[i]!.room))),
      ...(message ? [plate(rect(486, 840, 1186, 912), message)] : []));
  };

  const search = (room: number): void => {
    const status = el("p", { class: "msg", role: "status" }, t.searching);
    root.replaceChildren(el("div", { class: "mpanel" },
      el("img", { class: "on-me", src: avatarUrl(a.avatar, true), alt: "" }), el("p", { class: "msg" }, localStorage.getItem(NAME_KEY) ?? t.you),
      el("div", { class: "on-spin", "aria-hidden": "true" }), status,
      el("button", { class: "gbtn", onclick: () => rooms() }, t.cancel)));
    cancel = searchOpponent(serverRpc, room, versus, (e) => {
      if (e === "network") status.textContent = t.network; else rooms(t[e]);
    });
  };

  /** Level is removed; wins are not on the server yet, so the stats panels stay empty. */
  const versus = (f: Found): void => {
    show("vs", hot(t.back, rect(28, 18, 245, 95), () => rooms()), hot(t.home, rect(1438, 18, 1648, 95), a.onBack),
      face(a.avatar, rect(312, 205, 482, 375)), face(f.opponent.avatar ?? "boy", rect(1195, 205, 1365, 375)),
      plate(rect(245, 388, 548, 448), localStorage.getItem(NAME_KEY) ?? t.you), plate(rect(1130, 388, 1438, 448), f.opponent.name ?? `${t.player} ${f.opponent.player_code}`),
      plate(rect(240, 458, 552, 598), ""), plate(rect(1124, 458, 1440, 598), ""),
      plate(rect(600, 798, 1086, 912), t.soon, 1.5));
  };

  rooms();
  return { root, dispose: stop };
}
