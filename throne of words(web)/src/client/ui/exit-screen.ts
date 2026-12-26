import type { LanguageCode } from "../../shared/vocabulary";
import { artUrl } from "./art-text";
import { el } from "./dom";
import { EXIT_TEXT } from "./exit-strings";

export interface ExitActions { readonly lang: LanguageCode; readonly onStay: () => void; readonly onMute: () => void; readonly onReturn: () => void }

/**
 * Confirm, then a goodbye screen. A browser only lets a script close a window that a script (or an installed app) opened,
 * so after close() the browser goes back one page; with no earlier page the goodbye screen stays. The account stays signed in.
 */
export function buildExitScreen(a: ExitActions): HTMLElement {
  const lang = a.lang === "fa" ? "fa" : "en", t = EXIT_TEXT[lang];
  const panel = el("div", { class: "mpanel", dir: lang === "fa" ? "rtl" : "ltr" });
  const button = (label: string, cls: string, onclick: () => void): HTMLElement => el("button", { class: cls, onclick }, label);
  const leave = (): void => {
    a.onMute();
    panel.replaceChildren(el("h2", {}, t.bye), el("p", {}, t.hint), button(t.back, "gbtn", a.onReturn));
    window.close();
    if (window.history.length > 1) window.history.back(); // the page open before the game
  };
  panel.append(el("h2", {}, t.ask), button(t.yes, "gbtn", leave), " ", button(t.no, "gbtn alt", a.onStay));
  return el("div", { class: "dk", style: `--bg:url(${artUrl("menu", a.lang)})` }, panel);
}
