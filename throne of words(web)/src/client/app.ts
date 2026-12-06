import offlineJson from "../../data/config/offline.json";
import walletJson from "../../data/config/wallet.json";
import { systemClock } from "../shared/engine/types";
import { parseOfflineConfig } from "../shared/offline";
import type { LanguageCode } from "../shared/vocabulary";
import { startOfflineGame } from "./app/offline-game";
import { LocalEconomyService } from "./app/local-economy";
import { loadVocabulary } from "./app/vocabulary-loader";
import { el } from "./ui/dom";
import { buildMatchScreen } from "./ui/match-screen";
import { buildMenu } from "./ui/menu";
import { isRtl, makeT } from "./ui/strings";

const LANG_KEY = "tow.lang";
const readLang = (): LanguageCode => { try { return localStorage.getItem(LANG_KEY) === "en" ? "en" : "fa"; } catch { return "fa"; } };

/** Screen switcher: main menu <-> Offline match. */
export function startApp(root: HTMLElement): void {
  const config = parseOfflineConfig(offlineJson);
  const economy = new LocalEconomyService(localStorage, (walletJson as { startingCoins: number }).startingCoins);
  let lang = readLang();
  let dispose: (() => void) | null = null;

  const show = (node: HTMLElement): void => { dispose?.(); dispose = null; root.replaceChildren(node); };
  const applyLang = (): void => { document.documentElement.lang = lang; document.documentElement.dir = isRtl(lang) ? "rtl" : "ltr"; };

  const menu = (): void => {
    applyLang();
    show(buildMenu({
      lang, onOffline: () => void play(),
      onToggleLanguage: () => { lang = lang === "fa" ? "en" : "fa"; try { localStorage.setItem(LANG_KEY, lang); } catch { /* ignore */ } menu(); },
    }));
  };

  const play = async (): Promise<void> => {
    const t = makeT(lang);
    show(el("div", { class: "dk" }, el("p", { class: "boot" }, t("loading"))));
    const res = await startOfflineGame({ economy, config, language: lang, loadVocabulary, clock: systemClock, seed: (Math.random() * 2 ** 32) >>> 0 });
    if (!res.ok) {
      show(el("div", { class: "dk" }, el("div", { class: "mpanel" }, el("p", { class: "msg bad" }, t(res.reason === "load_failed" ? "loadFailed" : "notEnough")),
        el("button", { class: "gbtn", onclick: menu }, t("back")))));
      return;
    }
    const screen = buildMatchScreen({ session: res.session, vocabulary: res.vocabulary, config, lang, balance: res.balanceAfter, now: () => systemClock.now(), onAgain: () => void play(), onMenu: menu });
    show(screen.root);
    dispose = screen.dispose;
  };

  menu();
}
