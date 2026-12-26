import offlineJson from "../../data/config/offline.json";
import walletJson from "../../data/config/wallet.json";
import wheelJson from "../../data/config/wheel.json";
import { parseWheelConfig, WheelService } from "../shared/wheel";
import { WordLockService } from "../shared/words/lock";
import { parseFreeCoinsConfig, FreeCoinsService, NO_AD_PROVIDER } from "../shared/freecoins";
import freeCoinsJson from "../../data/config/free-coins.json";
import { localFreeCoinsStore } from "./app/freecoins-store";
import { buildFreeCoinsScreen } from "./ui/free-coins-screen";
import { parseDailyRewardsConfig, DailyRewardsService } from "../shared/dailyrewards";
import dailyRewardsJson from "../../data/config/daily-rewards.json";
import { localDailyRewardsStore } from "./app/dailyrewards-store";
import { buildDailyRewardsScreen } from "./ui/daily-rewards-screen";
import { createAchievements } from "./app/achievements-setup";
import { buildAchievementsScreen } from "./ui/achievements-screen";
import { createLeaderboard } from "./app/leaderboard-setup";
import { localWheelStore, localWordStore, secureRandom } from "./app/wheel-store";
import { buildWheelScreen } from "./ui/wheel-screen";
import { systemClock } from "../shared/engine/types";
import { parseOfflineConfig } from "../shared/offline";
import type { LanguageCode } from "../shared/vocabulary";
import { GameAudio } from "./app/audio";
import { MATCH_MIN_MS, PRELOAD_ART, preloadImages, STARTUP_MIN_MS } from "./app/loading";
import { HUMAN_ID, startOfflineGame } from "./app/offline-game";
import { loadSettings, saveSettings } from "./app/settings-store";
import { loadAvatar } from "./app/profile-store";
import avatarsJson from "../../data/config/avatars.json";
import type { AvatarPrices } from "../shared/player/avatar-shop";
import { buildAvatarScreen } from "./ui/avatar-screen";
import { LocalEconomyService, WALLET_KEY } from "./app/local-economy";
import { loadVocabulary } from "./app/vocabulary-loader";
import { NO_PAYMENT_PROVIDER } from "../shared/vip";
import { buildVipScreen } from "./ui/vip-screen";
import { el } from "./ui/dom";
import type { Match } from "./app/friends"; import { buildFriendsScreen } from "./ui/friends-screen"; import { startFriendsNotice } from "./ui/friends-notice"; import { buildExitScreen } from "./ui/exit-screen";
import { buildOnline } from "./ui/online-screens";
import { buildProfileScreen } from "./ui/profile-screen";
import { buildLoadingScreen } from "./ui/loading-screen";
import { buildMatchScreen } from "./ui/match-screen";
import { buildMenu } from "./ui/menu";
import { buildSettingsScreen, type SettingsView } from "./ui/settings-screen";
import { buildCoinsScreen, buildDiamondsScreen } from "./ui/coins-screen";
import { buildShopScreen } from "./ui/shop-screen";
import { buildVsScreen } from "./ui/vs-screen";
import { isRtl, makeT } from "./ui/strings";
const LANG_KEY = "tow.lang";
const readLang = (): LanguageCode => { try { return localStorage.getItem(LANG_KEY) === "en" ? "en" : "fa"; } catch { return "fa"; } };

/** Screen switcher: main menu <-> Offline match. */
export function startApp(root: HTMLElement): void {
  const config = parseOfflineConfig(offlineJson);
  const economy = new LocalEconomyService(localStorage, (walletJson as { startingCoins: number }).startingCoins);
  const wheelConfig = parseWheelConfig(wheelJson);
  const wordLock = new WordLockService(localWordStore(localStorage), () => systemClock.now());
  const wheelService = new WheelService(wheelConfig, localWheelStore(localStorage), economy, wordLock, HUMAN_ID, systemClock, secureRandom);
  const freeCoinsConfig = parseFreeCoinsConfig(freeCoinsJson);
  const freeCoinsService = new FreeCoinsService(freeCoinsConfig, localFreeCoinsStore(localStorage), economy, HUMAN_ID, systemClock);
  const dailyRewardsConfig = parseDailyRewardsConfig(dailyRewardsJson);
  const dailyRewardsService = new DailyRewardsService(dailyRewardsConfig, localDailyRewardsStore(localStorage), economy, HUMAN_ID, systemClock);
  const achievementsService = createAchievements(economy, HUMAN_ID, systemClock);
  const openTop = createLeaderboard(economy, HUMAN_ID);
  void wheelService.settle(); wordLock.list(); // a spin interrupted by a reload is paid now
  let lang = readLang();
  let settings = loadSettings(localStorage);
  const audio = new GameAudio();
  audio.apply(settings);
  audio.installButtonSounds();
  const saveLang = (code: LanguageCode): void => { lang = code; try { localStorage.setItem(LANG_KEY, lang); } catch { /* ignore */ } };
  let dispose: (() => void) | null = null;

  const show = (node: HTMLElement): void => { document.querySelector(".fr-toast")?.remove(); dispose?.(); dispose = null; root.replaceChildren(node); };
  const applyLang = (): void => { document.documentElement.lang = lang; document.documentElement.dir = isRtl(lang) ? "rtl" : "ltr"; };

  const menu = (): void => {
    applyLang();
    const m = buildMenu({
      avatar: loadAvatar(localStorage),
      lang, onOffline: vs, onOnline: () => online(), onWheel: wheel, onFreeCoins: freeCoins, onDailyRewards: dailyRewards, onAchievements: achievements, onLeaderboard: leaderboard, onFriends: friends, onExit: () => show(buildExitScreen({ lang, onStay: menu, onMute: () => audio.apply({ ...settings, music: false }), onReturn: () => { audio.apply(settings); menu(); } })), onShop: shop, onVip: vip, onProfile: () => profile(), wallet: economy, onSettings: (view) => openSettings(view),
      onToggleLanguage: () => { saveLang(lang === "fa" ? "en" : "fa"); menu(); },
    });
    show(m.root);
    dispose = m.dispose;
  };
  /** Settings, built once per use; `over` mounts it on top of a running match instead of replacing the screen. */
  const settingsOptions = (view: SettingsView | undefined, lockLanguage: boolean, onClose: () => void, onHome: () => void) => ({
    lang, settings, view, lockLanguage, onClose, onHome,
    onPreview: (d: typeof settings | null) => audio.apply(d ?? settings),
    onSave: (s: typeof settings) => { settings = s; saveSettings(localStorage, s); audio.apply(s); },
    onLanguage: saveLang,
  });
  const openSettings = (view?: SettingsView): void => { applyLang(); show(buildSettingsScreen(settingsOptions(view, false, menu, menu))); };
  /** Wheel of Fortune: rewards go into the same wallet the Battle screen reads. */
  const wheel = (): void => {
    applyLang();
    const w = buildWheelScreen({ lang, avatar: loadAvatar(localStorage), service: wheelService, config: wheelConfig, words: wordLock, wallet: economy, onBack: menu });
    show(w.root);
    dispose = w.dispose;
  };
  /** Free Coins: free claim every cooldown + ads; coins go through the central wallet. No real ad system is connected yet. */
  const freeCoins = (): void => {
    applyLang();
    const f = buildFreeCoinsScreen({ lang, avatar: loadAvatar(localStorage), service: freeCoinsService, config: freeCoinsConfig, ads: NO_AD_PROVIDER, wallet: economy, onBack: menu });
    show(f.root);
    dispose = f.dispose;
  };
  /** Daily Rewards: Day 1 to Day 7, one claim per calendar day; coins and diamonds go through the central wallet. */
  const dailyRewards = (): void => {
    applyLang();
    const d = buildDailyRewardsScreen({ lang, avatar: loadAvatar(localStorage), service: dailyRewardsService, config: dailyRewardsConfig, wallet: economy, onBack: menu });
    show(d.root);
    dispose = d.dispose;
  };
  /** Achievements: progress follows real game events; each reward is received by the player through the central wallet. */
  const achievements = (): void => {
    applyLang();
    const v = buildAchievementsScreen({ lang, service: achievementsService, wallet: economy, onBack: menu });
    show(v.root);
    dispose = v.dispose;
  };
  const leaderboard = (): void => { applyLang(); const v = openTop(lang, menu); show(v.root); dispose = v.dispose; };
  /** VIP: stored rewards work; direct buying waits for a real gateway. */
  const vip = (): void => { applyLang(); const v = buildVipScreen({ lang, words: wordLock, payments: NO_PAYMENT_PROVIDER, wallet: economy, onBack: menu }); show(v.root); dispose = v.dispose; };
  /** Shop main page: display only, nothing can be bought yet. */
  const shop = (): void => { applyLang(); const s = buildShopScreen({ lang, avatar: loadAvatar(localStorage), wallet: economy, onBack: menu, onCoins: coins, onDiamonds: diamonds, onAvatars: avatars }); show(s.root); dispose = s.dispose; };
  const avatars = (): void => openAvatars(shop);
  const openAvatars = (back: () => void, onSelected?: () => void): void => {
    applyLang();
    const v = buildAvatarScreen({ lang, wallet: economy, playerId: HUMAN_ID, prices: avatarsJson.avatars as AvatarPrices,
      storage: localStorage, onClose: back, ...(onSelected && { onSelected }), onCoins: coins, onDiamonds: diamonds });
    show(v.root);
    dispose = v.dispose;
  };
  const profile = (): void => { applyLang(); const v = buildProfileScreen({ lang, avatar: loadAvatar(localStorage), wallet: economy, storage: localStorage, onBack: menu, onAvatars: () => openAvatars(profile, profile) }); show(v.root); dispose = v.dispose; };
  const coins = (): void => {
    applyLang();
    const c = buildCoinsScreen({ lang, avatar: loadAvatar(localStorage), wallet: economy, onBack: shop });
    show(c.root);
    dispose = c.dispose;
  };
  const diamonds = (): void => {
    applyLang();
    const d = buildDiamondsScreen({ lang, avatar: loadAvatar(localStorage), wallet: economy, onBack: shop });
    show(d.root);
    dispose = d.dispose;
  };
  const friends = (): void => { applyLang(); const v = buildFriendsScreen({ lang, onBack: menu, onMatch: (m) => online(m) }); show(v.root); dispose = v.dispose; };
  const online = (invited?: Match): void => { applyLang(); const v = buildOnline({ ...(invited && { invited }), lang, avatar: loadAvatar(localStorage), wallet: economy.snapshot(), onBack: menu }); show(v.root); dispose = v.dispose; };
  /** Offline entry point: the VS screen comes first; nothing is charged until Start Game. */
  const vs = (): void => {
    applyLang();
    show(buildVsScreen({ lang, avatar: loadAvatar(localStorage), onStart: () => void play(), onBack: menu, onHome: menu }));
  };

  /** Runs `task` behind the Loading screen (at least `minMs`), then hands its result on. */
  const withLoading = <T,>(minMs: number, task: (report: (f: number) => void) => Promise<T>, onDone: (r: T) => void): void => {
    applyLang();
    const ld = buildLoadingScreen({ lang, minMs, task, onDone });
    show(ld.root);
    dispose = ld.dispose;
  };

  let starting = false;
  const play = async (): Promise<void> => {
    if (starting) return; // a double tap must never charge the entry fee twice
    starting = true;
    const t = makeT(lang);
    const res = await new Promise<Awaited<ReturnType<typeof startOfflineGame>>>((done) => withLoading(MATCH_MIN_MS,
      () => startOfflineGame({ economy, config, language: lang, loadVocabulary, clock: systemClock, seed: (Math.random() * 2 ** 32) >>> 0 }), done));
    starting = false;
    if (!res.ok) {
      show(el("div", { class: "dk" }, el("div", { class: "mpanel" }, el("p", { class: "msg bad" }, t(res.reason === "load_failed" ? "loadFailed" : "notEnough")),
        el("button", { class: "gbtn", onclick: menu }, t("back")))));
      return;
    }
    res.session.observe((before, after) => achievementsService.onMatchStep(before, after)); // words, matches and wins are counted as they happen
    const screen = buildMatchScreen({ session: res.session, vocabulary: res.vocabulary, config, lang, avatar: loadAvatar(localStorage), wallet: economy, now: () => systemClock.now(), onAgain: () => void play(), onMenu: menu,
      onSettings: () => {
        const node: HTMLElement = buildSettingsScreen(settingsOptions(undefined, true, () => node.remove(), () => { node.remove(); screen.askLeave(); }));
        root.append(node);
      } });
    show(screen.root);
    dispose = screen.dispose;
  };

  // another tab changed the wallet: update the counters here too
  window.addEventListener("tow:wallet", (e) => { const b = (e as CustomEvent).detail; if (b) economy.adopt(b); else economy.refresh(); });
  window.addEventListener("storage", (e) => { if (e.key === WALLET_KEY) economy.refresh(); });

  startFriendsNotice(root, () => lang, friends);
  // Startup: real preloading of the art and the word bank behind the Loading screen.
  const base = import.meta.env.BASE_URL;
  const urls = PRELOAD_ART.map((n) => new URL(`${base}assets/${n}.webp`, document.baseURI).href);
  withLoading(STARTUP_MIN_MS, async (report) => {
    let art = 0, bank = 0;
    const push = (): void => report(art * 0.85 + bank * 0.15);
    await Promise.all([preloadImages(urls, (f) => { art = f; push(); }), loadVocabulary(lang).then(() => { bank = 1; push(); }, () => { bank = 1; push(); })]);
  }, menu);
}
