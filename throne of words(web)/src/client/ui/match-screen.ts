import type { OfflineMatchConfig, OfflineMatchSession, OfflineMatchState } from "../../shared/offline";
import type { LanguageCode, VocabFile } from "../../shared/vocabulary";
import { el } from "./dom";
import { artText, artUrl } from "./art-text";
import { pos, REF_W, type Rect } from "./layout";
import type { WalletView } from "./counters";
export type { Rect } from "./layout";
import { buildResultScreen, preloadResultArt } from "./result-screen";
import { FACE, STAND, standIn, profileFace } from "./avatar-art";
import type { AvatarId } from "../../shared/player/avatar";
import { letterEmblemUrl, preloadEmblems, preloadFaEmblems } from "./letter-emblem";
import { categoryEmblemUrl, preloadCategoryEmblems } from "./category-emblem";
import { isRtl, makeT } from "./strings";

/** Geometry of the approved Gameplay art (1672 x 941 px, same grid as menu and VS). Live elements sit exactly on top of it. */
export const PLAY_TIMER: Rect = { x0: 786, y0: 26, x1: 946, y1: 80 };
export const PLAY_ROUND: Rect = { x0: 736, y0: 98, x1: 936, y1: 128 };
export const PLAY_SCORE_ME: Rect = { x0: 352, y0: 78, x1: 476, y1: 128 };
export const PLAY_SCORE_BOT: Rect = { x0: 1206, y0: 78, x1: 1326, y1: 128 };
export const PLAY_CATEGORY: Rect = { x0: 535, y0: 290, x1: 852, y1: 552 };
export const PLAY_LETTER: Rect = { x0: 880, y0: 335, x1: 1118, y1: 552 };
/** Emblem slots: the emblem image (gold icon + laurels + base) sits straight on the background, no box. */
export const PLAY_CATEGORY_EMBLEM: Rect = { x0: 500, y0: 270, x1: 830, y1: 654 };
export const PLAY_LETTER_EMBLEM: Rect = { x0: 809, y0: 332, x1: 1185, y1: 662 };
/** Persian letter emblems have their own canvas (taller), same base size and bottom as the English ones. */
export const PLAY_LETTER_EMBLEM_FA: Rect = { x0: 827, y0: 295, x1: 1167, y1: 662 };
export const PLAY_INFO: Rect = { x0: 440, y0: 656, x1: 1320, y1: 712 };
export const PLAY_REVEAL: Rect = { x0: 456, y0: 270, x1: 1216, y1: 580 };
/** How long the bot's word stays up (including the fade) before the next card appears. */
/** Coins and diamonds from the ONE wallet, under the player's plaque. */
export const PLAY_WALLET: Rect = { x0: 150, y0: 138, x1: 470, y1: 176 };
export const BOT_REVEAL_MS = 3500;
export const BOT_FADE_MS = 500;
export const PLAY_INPUT: Rect = { x0: 530, y0: 722, x1: 1008, y1: 790 };
export const PLAY_SUBMIT: Rect = { x0: 1040, y0: 712, x1: 1292, y1: 802 };
export const PLAY_SETTINGS: Rect = { x0: 640, y0: 842, x1: 826, y1: 884 };
export const PLAY_LEAVE: Rect = { x0: 846, y0: 842, x1: 1032, y1: 884 };

const at = (r: Rect): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";");
/** Emblem: no box, the image sits on the background. No emblem (e.g. Persian letters): the old plaque + text. */
const slot = (elm: HTMLElement, cls: string, plaque: Rect, emblem: Rect, on: boolean): void => {
  const next = on ? `pl pl-emblem-slot ${cls}` : `pl pl-plaque ${cls}`;
  if (elm.className !== next) { elm.className = next; elm.setAttribute("style", at(on ? emblem : plaque)); }
};
const cq = (px: number): string => `${((px / REF_W) * 100).toFixed(3)}cqw`;
export const formatClock = (ms: number): string => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export interface MatchScreenOptions {
  readonly session: OfflineMatchSession;
  readonly vocabulary: VocabFile;
  readonly config: OfflineMatchConfig;
  readonly lang: LanguageCode;
  /** Avatar saved in the player's profile. */
  readonly avatar: AvatarId;
  /** The ONE wallet: the coins and diamonds on this screen follow it live. */
  readonly wallet: WalletView;
  readonly now: () => number;
  readonly onAgain: () => void;
  readonly onMenu: () => void;
  /** Opens Settings on top of the running match. */
  readonly onSettings: () => void;
}

/** Gameplay screen: approved art as background; live timer, scores, category, letter, word entry on top. */
export function buildMatchScreen(o: MatchScreenOptions): { root: HTMLElement; dispose: () => void; askLeave: () => void } {
  const t = makeT(o.lang);
  const rtl = isRtl(o.lang);
  const { session, config } = o;
  const humanId = session.state.humanId;
  const botId = session.state.botId;

  const wallet = el("div", { class: "pl-wallet", style: at(PLAY_WALLET), dir: rtl ? "rtl" : "ltr" });
  const unsubscribe = o.wallet.subscribe((b) => wallet.textContent = `🪙 ${b.coins}  💎 ${b.diamonds}`);
  const timer = el("div", { class: "pl pl-timer", style: at(PLAY_TIMER), "aria-live": "off" });
  const round = el("div", { class: "pl pl-round", style: at(PLAY_ROUND), dir: rtl ? "rtl" : "ltr" });
  const scoreMe = el("div", { class: "pl pl-score", style: at(PLAY_SCORE_ME) });
  const scoreBot = el("div", { class: "pl pl-score", style: at(PLAY_SCORE_BOT) });
  const category = el("div", { class: "pl pl-plaque pl-category", style: at(PLAY_CATEGORY) });
  const letter = el("div", { class: "pl pl-plaque pl-letter", style: at(PLAY_LETTER), "aria-live": "polite" });
  const msg = el("p", { class: "pl-msg", role: "status", "aria-live": "polite" });
  const info = el("div", { class: "pl pl-info", style: at(PLAY_INFO), dir: rtl ? "rtl" : "ltr" }, msg);
  const revealWord = el("strong", { class: "pl-reveal-word" });
  const reveal = el("div", { class: "pl pl-reveal hidden", style: at(PLAY_REVEAL), dir: rtl ? "rtl" : "ltr", role: "status" },
    el("span", {}, `${t("bot")} ${t("answered")}`), revealWord);
  session.botRevealMs = BOT_REVEAL_MS;
  let revealUntil = 0;
  let seenRounds = 0;
  const input = el("input", { class: "pl pl-input", style: at(PLAY_INPUT), type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: false,
    placeholder: t("typeWord"), "aria-label": t("typeWord"), dir: rtl ? "rtl" : "ltr", enterkeyhint: "send" });
  const confirm = el("div", { class: "overlay pl-overlay hidden" },
    el("div", { class: "mpanel pop", dir: rtl ? "rtl" : "ltr" }, el("p", {}, t("quitConfirm")), el("div", { class: "row" },
      el("button", { class: "gbtn", onclick: () => { session.forfeit(); confirm.classList.add("hidden"); render(); } }, t("yes")),
      el("button", { class: "gbtn alt", onclick: () => confirm.classList.add("hidden") }, t("no")))));

  const submit = (): void => {
    if (o.now() < revealUntil) return;
    const res = session.submitHumanWord(input.value, session.state.round);
    if (res.ok) { input.value = ""; msg.textContent = t("accepted"); msg.className = "pl-msg ok"; }
    else { msg.textContent = t(res.violation.code); msg.className = "pl-msg bad"; }
    render();
    input.focus();
  };
  input.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") submit(); });

  const btn = (cls: string, r: Rect, label: string, onclick: () => void): HTMLElement =>
    el("button", { class: cls, style: at(r), "aria-label": label, title: label, onclick }, cls.includes("pill") ? label : "");

  const stage = el("div", { class: "stage play-stage", role: "region", "aria-label": t("vsScreen"), dir: "ltr" },
    wallet, timer, round, scoreMe, scoreBot, ...artText(o.lang, "play"), category, letter, reveal, info, input,
    btn("hot hot-submit", PLAY_SUBMIT, t("submit"), submit),
    btn("pill-how pl-pill", PLAY_SETTINGS, t("settings"), o.onSettings),
    btn("pill-how pl-pill", PLAY_LEAVE, t("leave"), () => confirm.classList.remove("hidden")),
    confirm);
  stage.prepend(...standIn(o.avatar, artUrl("play", o.lang), STAND.play, [[{ x0: 392, y0: 684, x1: 1170, y1: 838 }, 50]]), profileFace(o.avatar, FACE.play));
  const root = el("div", { class: "dk", style: `--bg:url(${artUrl("play", o.lang)})` }, stage);


  let shownRound = -1;
  let finished = false;
  let shownMe = -1;
  let shownBot = -1;
  const label = (id: string | null): string => (id === humanId ? t("you") : id === botId ? t("bot") : t("noAnswer"));

  function render(): void {
    const s: OfflineMatchState = session.advance();
    const now = o.now();
    const me = s.scores[humanId] ?? 0;
    const bot = s.scores[botId] ?? 0;
    if (me !== shownMe) { shownMe = me; scoreMe.textContent = String(me); }
    if (bot !== shownBot) { shownBot = bot; scoreBot.textContent = String(bot); }
    if (s.rounds.length > seenRounds) {
      seenRounds = s.rounds.length;
      const rec = s.rounds[s.rounds.length - 1]!;
      if (rec.winnerId === botId && rec.word) {
        revealUntil = s.phase === "playing" ? s.cardStartedAt : now + BOT_REVEAL_MS;
        revealWord.textContent = rec.word;
        msg.textContent = "";
      }
    }
    // The cards (and the result panel) wait until the bot's word has been shown; quitting skips the wait.
    const revealing = now < revealUntil && s.result?.reason !== "forfeit";
    reveal.classList.toggle("hidden", !revealing);
    reveal.classList.toggle("fading", revealing && revealUntil - now <= BOT_FADE_MS);
    input.readOnly = revealing;
    if (revealing) return;
    if (s.phase === "finished") {
      if (!finished) {
        finished = true;
        confirm.classList.add("hidden");
        root.append(buildResultScreen({ state: s, lang: o.lang, avatar: o.avatar, entryFee: config.entryFee, onAgain: o.onAgain, onMenu: o.onMenu }));
        input.disabled = true;
      }
      return;
    }
    const left = Math.max(0, s.cardDeadline - o.now());
    timer.textContent = formatClock(left);
    timer.classList.toggle("low", left < 5000);
    if (s.round !== shownRound) {
      shownRound = s.round;
      // New letter and category: start with an empty box (no need to erase the old word by hand).
      input.value = "";
      round.textContent = s.suddenDeath ? `${t("suddenDeath")} ${s.round}` : `${t("card")} ${s.round} / ${config.cardsPerMatch}`;
      const shown = o.lang === "en" ? s.card.letter.toUpperCase() : s.card.letter;
      const src = letterEmblemUrl(shown, o.lang);
      slot(letter, "pl-letter", PLAY_LETTER, o.lang === "fa" ? PLAY_LETTER_EMBLEM_FA : PLAY_LETTER_EMBLEM, !!src);
      if (src) letter.replaceChildren(el("img", { class: "pl-emblem", src, alt: shown, draggable: false, "data-letter": shown }));
      else letter.textContent = shown;
      const catName = o.vocabulary.categories[s.card.categoryId]?.name ?? s.card.categoryId;
      const catSrc = categoryEmblemUrl(s.card.categoryId);
      slot(category, "pl-category", PLAY_CATEGORY, PLAY_CATEGORY_EMBLEM, !!catSrc);
      category.title = catName;
      if (catSrc) category.replaceChildren(el("img", { class: "pl-emblem", src: catSrc, alt: catName, draggable: false, "data-category": s.card.categoryId }));
      else category.textContent = catName;
    }
  }

  if (o.lang === "en") preloadEmblems();
  if (o.lang === "fa") preloadFaEmblems();
  preloadCategoryEmblems();
  preloadResultArt(o.avatar, o.lang);
  const tick = window.setInterval(render, 100);
  render();
  queueMicrotask(() => input.focus());
  return { root, askLeave: () => confirm.classList.remove("hidden"), dispose: () => { window.clearInterval(tick); unsubscribe(); } };
}
