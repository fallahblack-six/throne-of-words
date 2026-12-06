import type { OfflineMatchConfig, OfflineMatchSession, OfflineMatchState } from "../../shared/offline";
import type { LanguageCode, VocabFile } from "../../shared/vocabulary";
import { menuAsset } from "./menu";
import { el } from "./dom";
import { buildResult } from "./result-view";
import { isRtl, makeT } from "./strings";

export interface MatchScreenOptions {
  readonly session: OfflineMatchSession;
  readonly vocabulary: VocabFile;
  readonly config: OfflineMatchConfig;
  readonly lang: LanguageCode;
  /** Balance after the entry fee was charged. */
  readonly balance: number;
  readonly now: () => number;
  readonly onAgain: () => void;
  readonly onMenu: () => void;
}

/** Live match view: card (letter + category), real countdown, word entry, scores, last-card result, final result. */
export function buildMatchScreen(o: MatchScreenOptions): { root: HTMLElement; dispose: () => void } {
  const t = makeT(o.lang);
  const { session, config } = o;
  const humanId = session.state.humanId;
  const botId = session.state.botId;

  const round = el("div", { class: "round" });
  const scores = el("div", { class: "scores" });
  const letter = el("div", { class: "letter", "aria-live": "polite" });
  const category = el("div", { class: "category" });
  const barFill = el("div", { class: "bar-fill" });
  const secs = el("span", { class: "secs" });
  const last = el("p", { class: "last" });
  const msg = el("p", { class: "msg", role: "status", "aria-live": "polite" });
  const input = el("input", { class: "word", type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: false,
    placeholder: t("typeWord"), "aria-label": t("typeWord"), dir: isRtl(o.lang) ? "rtl" : "ltr", enterkeyhint: "send" });
  const confirm = el("div", { class: "overlay hidden" },
    el("div", { class: "dialog" }, el("p", {}, t("quitConfirm")), el("div", { class: "row" },
      el("button", { class: "gbtn", onclick: () => { session.forfeit(); confirm.classList.add("hidden"); render(); } }, t("yes")),
      el("button", { class: "gbtn alt", onclick: () => confirm.classList.add("hidden") }, t("no")))));

  const submit = (): void => {
    const res = session.submitHumanWord(input.value, session.state.round);
    if (res.ok) { input.value = ""; msg.textContent = t("accepted"); msg.className = "msg ok"; }
    else { msg.textContent = t(res.violation.code); msg.className = "msg bad"; }
    render();
    input.focus();
  };
  input.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") submit(); });

  const playing = el("div", { class: "playing" }, round, scores,
    el("div", { class: "card" }, letter, category),
    el("div", { class: "timer" }, el("div", { class: "bar" }, barFill), secs),
    last,
    el("div", { class: "row" }, input, el("button", { class: "gbtn", onclick: submit }, t("submit"))),
    msg,
    el("button", { class: "gbtn alt quit", onclick: () => confirm.classList.remove("hidden") }, t("quit")));
  const panel = el("div", { class: "mpanel", dir: isRtl(o.lang) ? "rtl" : "ltr" }, el("div", { class: "coins" }, ""), playing, confirm);
  const coins = panel.firstElementChild as HTMLElement;
  const root = el("div", { class: "dk", style: `--bg:url(${menuAsset("menu-bg")})` }, panel);

  let shownRound = -1;
  let finished = false;
  const label = (id: string | null): string => (id === humanId ? t("you") : id === botId ? t("bot") : t("noAnswer"));

  function render(): void {
    const s: OfflineMatchState = session.advance();
    if (s.phase === "finished") {
      if (!finished) {
        finished = true;
        playing.replaceWith(buildResult(s, { t, balance: o.balance, entryFee: config.entryFee, onAgain: o.onAgain, onMenu: o.onMenu }));
        confirm.remove();
      }
      return;
    }
    coins.textContent = `${t("coins")}: ${o.balance}`;
    scores.textContent = `${t("you")} ${s.scores[humanId] ?? 0}  :  ${s.scores[botId] ?? 0} ${t("bot")}`;
    const left = Math.max(0, s.cardDeadline - o.now());
    barFill.style.width = `${(left / config.cardTimeMs) * 100}%`;
    barFill.classList.toggle("low", left < 5000);
    secs.textContent = String(Math.ceil(left / 1000));
    if (s.round !== shownRound) {
      shownRound = s.round;
      round.textContent = s.suddenDeath ? `${t("suddenDeath")} ${s.round}` : `${t("card")} ${s.round} / ${config.cardsPerMatch}`;
      letter.textContent = o.lang === "en" ? s.card.letter.toUpperCase() : s.card.letter;
      category.textContent = o.vocabulary.categories[s.card.categoryId]?.name ?? s.card.categoryId;
      const prev = s.rounds[s.rounds.length - 1];
      last.textContent = prev ? `${t("lastCard")}: ${prev.winnerId ? `${label(prev.winnerId)} ${t("answered")} «${prev.word}»` : t("noAnswer")}` : "";
    }
  }

  const timer = window.setInterval(render, 100);
  render();
  queueMicrotask(() => input.focus());
  return { root, dispose: () => window.clearInterval(timer) };
}
