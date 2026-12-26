import { toAvatarId, type AvatarId } from "../../shared/player/avatar";
import type { Found, Rpc } from "../app/matchmaking";
import { avatarUrl, standIn } from "./avatar-art";
import { pos } from "./layout";
import { PLAY_CATEGORY_EMBLEM } from "./match-screen";
import { categoryEmblemUrl } from "./category-emblem";
import { el } from "./dom";
import { letterEmblemUrl } from "./letter-emblem";
import type { ONLINE_TEXT } from "./online-strings";

export interface State {
  room: number; status: string; lang: string; mine: number; theirs: number; card_no: number; letter: string; category: string;
  card_left: number; match_left: number | null; last_word: string | null; last_mine: boolean | null;
  result: "win" | "loss" | "draw" | null; accepted: boolean;
}

/** Online only: enlarged so the letter is as tall as the category emblem (the letter canvases have wide margins). */
const LETTER_EN = { x0: 756, y0: 235, x1: 1239, y1: 660 } as const;
const LETTER_FA = { x0: 730, y0: 94, x1: 1264, y1: 670 } as const;
/** Narrower than Offline so neither body covers the word bar. */
const ONLINE_STAND = { cx: 205, bottom: 872, height: 660 } as const;
/** Match art is 1692 x 930. */
const at = (x0: number, y0: number, x1: number, y1: number): string =>
  `left:${x0 / 16.92}%;top:${y0 / 9.3}%;width:${(x1 - x0) / 16.92}%;height:${(y1 - y0) / 9.3}%`;
const plate = (style: string, size = 2): HTMLElement => el("div", { class: "on-plate", style: `${style};font-size:${size}cqw` });

export function buildOnlineMatch(o: {
  rpc: Rpc; found: Found; t: (typeof ONLINE_TEXT)["fa" | "en"]; name: string; avatar: AvatarId; onDone: (s: State) => void;
}): { nodes: HTMLElement[]; dispose: () => void } {
  const { t } = o;
  const me = plate(at(262, 25, 522, 68)), them = plate(at(1140, 25, 1385, 68));
  const myScore = plate(at(262, 68, 522, 126), 3), theirScore = plate(at(1140, 68, 1385, 126), 3);
  const timer = plate(at(765, 20, 955, 78), 3), word = plate(at(470, 652, 1222, 700), 2.2);
  me.textContent = o.name; them.textContent = o.found.opponent.name ?? o.found.opponent.player_code;
  const letter = el("img", { class: "on-card", alt: "" });
  const category = el("img", { class: "on-card", alt: "" });
  const input = el("input", { class: "on-input", style: at(510, 706, 998, 780), maxlength: "40", autocomplete: "off", "aria-label": t.type, placeholder: t.type }) as HTMLInputElement;
  const face = (id: string, style: string): HTMLElement => el("img", { class: "pf-face", src: avatarUrl(id as AvatarId, true), alt: "", style });

  /** Same emblem slots as the Offline screen. */
  const place = (img: HTMLElement, r: typeof PLAY_CATEGORY_EMBLEM): void => img.setAttribute("style", Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";"));
  const art = new URL(`${import.meta.env.BASE_URL}assets/online/match.webp`, document.baseURI).href;
  const bodies = [...standIn(o.avatar, art, ONLINE_STAND), ...standIn(toAvatarId(o.found.opponent.avatar), art, { ...ONLINE_STAND, cx: 1672 - ONLINE_STAND.cx })];
  let card = 0, over = false, busy = false, timerId: ReturnType<typeof setTimeout> | undefined, disposed = false;
  const render = (s: State): void => {
    myScore.textContent = String(s.mine); theirScore.textContent = String(s.theirs);
    timer.textContent = String(s.match_left ? `${s.match_left} | ${s.card_left}` : s.card_left);
    if (s.card_no !== card) {
      card = s.card_no; input.value = ""; input.dir = s.lang === "fa" ? "rtl" : "ltr";
      letter.src = letterEmblemUrl(s.letter, s.lang) ?? ""; letter.alt = s.letter;
      category.src = categoryEmblemUrl(s.category) ?? ""; category.alt = s.category;
      place(category, PLAY_CATEGORY_EMBLEM); place(letter, s.lang === "fa" ? LETTER_FA : LETTER_EN);
      input.focus();
    }
    word.hidden = !s.last_word;
    word.textContent = s.last_word ? `${s.last_mine ? o.name : them.textContent}: ${s.last_word}` : "";
    if (s.status !== "active" && !over) {
      over = true; clearTimeout(timerId);
      o.onDone(s);
    }
  };
  const call = async (extra: { p_word?: string; p_card?: number; p_leave?: boolean } = {}): Promise<State | null> => {
    try {
      const r = await o.rpc("play_match", { p_match: o.found.match_id, ...extra });
      if (r.error || disposed) return null;
      render(r.data as State);
      return r.data as State;
    } catch { return null; }
  };
  const poll = async (): Promise<void> => {
    await call();
    if (!over && !disposed) timerId = setTimeout(() => void poll(), 1000);
  };
  const submit = async (): Promise<void> => {
    if (busy || over || !input.value.trim()) return;
    busy = true;
    const s = await call({ p_word: input.value, p_card: card });
    busy = false;
    input.classList.toggle("on-bad", s?.accepted !== true);
  };
  input.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") void submit(); });
  input.addEventListener("input", () => input.classList.remove("on-bad"));
  const hot = (label: string, style: string, onclick: () => void): HTMLElement =>
    el("button", { class: "hot hot-join", style, "aria-label": label, title: label, onclick });
  void poll();
  return {
    nodes: [...bodies, me, them, myScore, theirScore, timer, face(o.avatar, at(133, 15, 263, 145)), face(toAvatarId(o.found.opponent.avatar), at(1375, 15, 1505, 145)),
      category, letter, word, input, hot(t.submit, at(1035, 702, 1270, 785), () => void submit()),
      hot(t.leave, at(725, 820, 930, 868), () => void call({ p_leave: true }))],
    dispose: () => { disposed = true; clearTimeout(timerId); },
  };
}
