import { toAvatarId, type AvatarId } from "../../shared/player/avatar";
import { avatarUrl, standIn } from "./avatar-art";
import { el } from "./dom";
import type { Match } from "../app/friends";
import { resultActions } from "./result-actions";
import type { ONLINE_TEXT } from "./online-strings";

export interface ResultInfo {
  readonly result: "win" | "loss" | "draw"; readonly mine: number; readonly theirs: number; readonly fee: number;
  readonly me: { name: string; avatar: AvatarId }; readonly them: { name: string; avatar: string };
  readonly t: (typeof ONLINE_TEXT)["fa" | "en"]; readonly fa: boolean; readonly onMenu: () => void;
  readonly matchId: string; readonly onRematch: (m: Match) => void;
}

/** Each half of the approved online result art is 835 x 941. */
const box = (x0: number, y0: number, x1: number, y1: number): string =>
  `left:${x0 / 8.35}%;top:${y0 / 9.41}%;width:${(x1 - x0) / 8.35}%;height:${(y1 - y0) / 9.41}%`;
const plate = (style: string, value: string, size = 4): HTMLElement =>
  el("div", { class: "on-plate", style: `${style};font-size:${size}cqw` }, value);

export function buildOnlineResult(o: ResultInfo): { root: HTMLElement; dispose: () => void } {
  const { t } = o, lost = o.result === "loss";
  const blank = o.fa || o.result === "draw" ? "-blank" : "";
  const art = new URL(`${import.meta.env.BASE_URL}assets/online/${lost ? "lose" : "win"}${blank}.webp`, document.baseURI).href;
  const body = (id: AvatarId, cx: number): HTMLElement[] => standIn(id, art, { cx, bottom: 700, height: 560 }, [], { w: 835, h: 941 });
  const face = (id: string, x: number): HTMLElement => el("img", { class: "pf-face", src: avatarUrl(id as AvatarId, true), alt: "", style: box(x - 65, 498, x + 65, 628) });
  const note = plate(box(120, 900, 715, 938), "", 3);
  note.hidden = true;
  const hot = (label: string, style: string, onclick: () => void): HTMLElement =>
    el("button", { class: "hot hot-join", style, "aria-label": label, title: label, onclick });
  const act = resultActions(o.matchId, o.fa, (text) => { note.hidden = false; note.textContent = text; }, o.onRematch);
  const coins = o.result === "win" ? `+${o.fee * 2}` : lost ? `-${o.fee}` : "0";
  const card = el("div", { class: "rs-card", role: "dialog", "aria-label": t[o.result] },
    el("img", { class: "rs-img", src: art, alt: "", style: "inset:0;width:100%;height:100%" }),
    ...body(o.me.avatar, 150), ...body(toAvatarId(o.them.avatar), 685),
    el("img", { class: "rs-img", src: art.replace(".webp", "-front.webp"), alt: "", style: "inset:0;width:100%;height:100%;pointer-events:none" }),
    plate(box(100, 28, 298, 112), o.me.name, 3.4), plate(box(538, 28, 738, 112), o.them.name, 3.4),
    ...(o.fa || o.result === "draw" ? [plate(box(210, 405, 625, 488), t.titles[o.result], 7), ...(lost ? [plate(box(228, 612, 610, 640), "", 2)] : [])] : []),
    face(o.me.avatar, 164), face(o.them.avatar, lost ? 678 : 693),
    plate(box(262, 505, 408, 548), o.me.name, 3.4), plate(box(448, 505, 600, 548), o.them.name, 3.4),
    plate(box(262, 552, 408, 612), String(o.mine), 6), plate(box(448, 552, 600, 612), String(o.theirs), 6),
    plate(box(292, 660, 400, 702), coins), plate(box(528, 660, 610, 702), o.result === "win" ? "+5" : lost ? "-3" : "0"),
    hot(t.like, box(57, 727, 290, 800), () => act.send("like")), hot(t.dislike, box(303, 727, 532, 800), () => act.send("dislike")), hot(t.friend, box(545, 727, 788, 800), () => act.send("friend")),
    hot(t.again, box(97, 818, 425, 895), () => act.send("rematch")), hot(t.menu, box(452, 818, 750, 895), o.onMenu), note);
  return { root: el("div", { class: "rs" }, card), dispose: act.dispose };
}
