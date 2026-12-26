import type { LanguageCode } from "../../shared/vocabulary";
import { watchFriends } from "../app/friends";
import { el } from "./dom";
import { FRIENDS_TEXT } from "./friends-strings";

/** Online status while the game is open; an invite shows a small notice on the main menu only. */
export function startFriendsNotice(root: HTMLElement, lang: () => LanguageCode, open: () => void): void {
  const notice = el("button", { class: "fr-toast", onclick: () => { notice.remove(); open(); } });
  watchFriends((p) => {
    if (!p.incoming || !root.querySelector("[data-id=friends]")) return notice.remove();
    notice.textContent = `${p.incoming.from.name ?? p.incoming.from.code} ${FRIENDS_TEXT[lang() === "fa" ? "fa" : "en"].from} — ${FRIENDS_TEXT[lang() === "fa" ? "fa" : "en"].open}`;
    document.body.append(notice);
  });
}
