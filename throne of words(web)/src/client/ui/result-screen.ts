import { profileFace, standIn, type Cover } from "./avatar-art";
import type { AvatarId } from "../../shared/player/avatar";
import type { OfflineMatchState } from "../../shared/offline";
import type { LanguageCode } from "../../shared/vocabulary";
import { el } from "./dom";
import { isRtl, makeT } from "./strings";

/** Size of one panel of the approved result art. */
export const RES_W = 835;
export const RES_H = 941;

export type Outcome = "win" | "lose" | "draw";
/** Read from the real match result (quitting is recorded as a bot win, so it shows as a loss). */
export const outcomeOf = (s: OfflineMatchState): Outcome =>
  s.result!.winnerPlayerId === null ? "draw" : s.result!.winnerPlayerId === s.humanId ? "win" : "lose";

export interface ResultScreenOptions {
  readonly state: OfflineMatchState;
  readonly lang: LanguageCode;
  readonly avatar: AvatarId;
  readonly entryFee: number;
  readonly onAgain: () => void;
  readonly onMenu: () => void;
}

const url = (name: string): string => new URL(`${import.meta.env.BASE_URL}assets/result/${name}.webp`, document.baseURI).href;
const box = (x0: number, y0: number, x1: number, y1: number): string =>
  `left:${(x0 / RES_W) * 100}%;top:${(y0 / RES_H) * 100}%;width:${((x1 - x0) / RES_W) * 100}%;height:${((y1 - y0) / RES_H) * 100}%`;

/**
 * One piece of art per outcome and language: scene, robot and result frame together. English keeps the words that are painted in
 * (title, names, labels); Persian and draws get the text-free version and the words are written here. Scores are always live.
 * A draw has no art of its own yet: it uses the text-free winning frame.
 */
export function resultLayers(outcome: Outcome, _avatar: AvatarId, lang: LanguageCode): string[] {
  const kind = outcome === "lose" ? "lose" : "win";
  return [`scene-${kind}-${lang === "fa" || outcome === "draw" ? "fa" : "en"}`];
}

/** Where the avatar stands in the result art (835 x 941): behind the title banner and the score board. */
const RES_STAND = { cx: 268, bottom: 870, height: 835 } as const;
const RES_COVERS: readonly Cover[] = [
  [{ x0: 312, y0: 336, x1: 536, y1: 470 }, 26], // crown
  [{ x0: 170, y0: 446, x1: 720, y1: 620 }, 34], // title banner
  [{ x0: 56, y0: 462, x1: 190, y1: 620 }, 40], [{ x0: 700, y0: 462, x1: 806, y1: 620 }, 40], // banner wings
  [{ x0: 46, y0: 576, x1: 806, y1: 941 }, 40], // score board and buttons
];

export function buildResultScreen(o: ResultScreenOptions): HTMLElement {
  const t = makeT(o.lang);
  const outcome = outcomeOf(o.state);
  const pose = outcome === "lose" ? "lose" : "win";
  /** English words are part of the art; Persian (and the draw frame) are written here. */
  const written = o.lang === "fa" || outcome === "draw";
  const dir = isRtl(o.lang) ? "rtl" : "ltr";
  const text = (cls: string, style: string, value: string): HTMLElement => el("div", { class: `rs-text ${cls}`, style, dir }, value);
  const img = (name: string, style = "inset:0;width:100%;height:100%"): HTMLElement =>
    el("img", { class: "rs-img", src: url(name), alt: "", draggable: false, style });
  const score = (id: string): string => String(o.state.scores[id] ?? 0);
  const title = t(outcome === "win" ? "youWin" : outcome === "lose" ? "youLost" : "drawTitle");

  const scene = resultLayers(outcome, o.avatar, o.lang)[0]!;
  const card = el("div", { class: "rs-card", role: "dialog", "aria-label": title, "data-outcome": outcome },
    img(scene),
    ...standIn(o.avatar, url(scene), RES_STAND, RES_COVERS, { w: RES_W, h: RES_H }),
    profileFace(o.avatar, { x0: 86, y0: 598, x1: 222, y1: 734 }, { w: RES_W, h: RES_H }),
    el("h2", { class: "sr-only" }, title),
    text("rs-score rs-you", box(249, 650, 409, 712), score(o.state.humanId)),
    text("rs-score rs-bot", box(449, 650, 609, 712), score(o.state.botId)),
    ...(written ? [
      text(`rs-title ${outcome === "lose" ? "lost" : "won"}`, box(209, 463, 634, 553), title),
      text("rs-name", box(249, 604, 409, 650), t("you")),
      text("rs-name", box(449, 604, 609, 650), t("bot")),
      ...(outcome === "lose" ? [text("rs-luck", box(234, 730, 610, 768), t("betterLuck"))] : []),
      text("rs-label", box(179, 796, 389, 858), t("playAgain")),
      text("rs-label", box(539, 796, 754, 858), t("mainMenu")),
    ] : []),
    el("button", { class: "hot", "data-action": "again", style: box(65, 776, 415, 872), "aria-label": `${t("playAgain")} (${t("entryFee")}: ${o.entryFee})`, title: `${t("entryFee")}: ${o.entryFee}`, onclick: o.onAgain }),
    el("button", { class: "hot", "data-action": "menu", style: box(442, 776, 794, 872), "aria-label": t("mainMenu"), onclick: o.onMenu }));
  return el("div", { class: "rs" }, card);
}

/** Fetches the art while the match runs, so the result appears at once. */
export function preloadResultArt(avatar: AvatarId, lang: LanguageCode): void {
  for (const outcome of ["win", "lose"] as const)
    for (const n of resultLayers(outcome, avatar, lang)) new Image().src = url(n);
}
