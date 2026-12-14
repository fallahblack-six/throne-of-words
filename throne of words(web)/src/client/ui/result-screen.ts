import { avatarUrl } from "./avatar-art";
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
 * Layers, back to front: background, approved game robot, the player's avatar pose, the frame art, portraits, live text.
 * A draw has no art of its own yet: it uses the text-free purple frame and the winning pose.
 */
export function resultLayers(outcome: Outcome, avatar: AvatarId, lang: LanguageCode): string[] {
  const pose = outcome === "lose" ? "lose" : "win";
  const frame = outcome === "draw" ? "ui-win-fa" : `ui-${outcome}-${lang === "fa" ? "fa" : "en"}`;
  // only the king has posed result art; other avatars are drawn from their own pictures
  return ["bg", "bot", ...(avatar === "king" ? [`avatar-king-${pose}`] : []), frame];
}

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

  const card = el("div", { class: "rs-card", role: "dialog", "aria-label": title, "data-outcome": outcome },
    ...resultLayers(outcome, o.avatar, o.lang).flatMap((n, i) => (i === 1 && o.avatar !== "king"
      ? [img(n), el("img", { class: "rs-img", src: avatarUrl(o.avatar), alt: "", style: `${box(66, 53, 483, 600)};object-fit:contain;object-position:center top` })]
      : [img(n)])),
    o.avatar === "king" ? img(`portrait-king-${pose}`, box(90, 649, 202, 761))
      : el("img", { class: "rs-img", src: avatarUrl(o.avatar, true), alt: "", style: `${box(90, 649, 202, 761)};border-radius:50%` }),
    img("portrait-bot", box(630, 649, 742, 761)),
    el("h2", { class: "sr-only" }, title),
    text("rs-score rs-you", box(245, 692, 405, 754), score(o.state.humanId)),
    text("rs-score rs-bot", box(445, 692, 605, 754), score(o.state.botId)),
    ...(written ? [
      text(`rs-title ${outcome === "lose" ? "lost" : "won"}`, box(205, 505, 630, 595), title),
      text("rs-name", box(245, 646, 405, 692), t("you")),
      text("rs-name", box(445, 646, 605, 692), t("bot")),
      ...(outcome === "lose" ? [text("rs-luck", box(230, 772, 606, 810), t("betterLuck"))] : []),
      text("rs-label", box(175, 838, 385, 900), t("playAgain")),
      text("rs-label", box(535, 838, 750, 900), t("mainMenu")),
    ] : []),
    el("button", { class: "hot", "data-action": "again", style: box(60, 820, 410, 916), "aria-label": `${t("playAgain")} (${t("entryFee")}: ${o.entryFee})`, title: `${t("entryFee")}: ${o.entryFee}`, onclick: o.onAgain }),
    el("button", { class: "hot", "data-action": "menu", style: box(434, 820, 786, 916), "aria-label": t("mainMenu"), onclick: o.onMenu }));
  return el("div", { class: "rs" }, card);
}

/** Fetches the art while the match runs, so the result appears at once. */
export function preloadResultArt(avatar: AvatarId, lang: LanguageCode): void {
  for (const outcome of ["win", "lose"] as const)
    for (const n of [...resultLayers(outcome, avatar, lang), ...(avatar === "king" ? [`portrait-king-${outcome}`] : []), "portrait-bot"]) new Image().src = url(n);
}
