import { toAvatarId } from "../../shared/player/avatar";
import type { Friend } from "../app/friends";
import { avatarUrl } from "./avatar-art";
import { el } from "./dom";
import type { FriendsText } from "./friends-strings";
import { pos } from "./layout";

export const at = (x0: number, y0: number, x1: number, y1: number): string => Object.entries(pos({ x0, y0, x1, y1 })).map(([k, v]) => `${k}:${v}`).join(";");
export const nameOf = (f: Friend, t: FriendsText): string => f.name ?? `${t.player} ${f.code}`;
export const btn = (label: string, cls: string, onclick: () => void, title = label): HTMLButtonElement =>
  el("button", { class: `fr-btn ${cls}`, title, "aria-label": title, onclick }, label);
export const row = (f: Friend, t: FriendsText, sub: string, subClass: string, ...actions: HTMLElement[]): HTMLElement =>
  el("div", { class: "fr-row" },
    el("img", { class: "fr-face", src: avatarUrl(toAvatarId(f.avatar), true), alt: "" }),
    el("div", { class: "fr-who" }, el("bdi", { class: "fr-name" }, nameOf(f, t)), el("span", { class: `fr-sub ${subClass}` }, sub)),
    ...actions);
