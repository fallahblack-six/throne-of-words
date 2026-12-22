import type { LanguageCode } from "../../shared/vocabulary";
import { LOADING_EN, LOADING_FA } from "./loading-strings";
import { SETTINGS_EN, SETTINGS_FA } from "./settings-strings";
import { WHEEL_EN, WHEEL_FA } from "./wheel-strings";
import { ART_EN, ART_FA } from "./art-strings";
import { SHOP_EN, SHOP_FA } from "./shop-strings";
import { FREE_EN, FREE_FA } from "./free-coins-strings";
import { DAILY_EN, DAILY_FA } from "./daily-rewards-strings";
import { LB_EN, LB_FA } from "./leaderboard-strings";
import { ACH_EN, ACH_FA } from "./achievements-strings";
import { VIP_EN, VIP_FA } from "./vip-strings";
import { RESULT_EN, RESULT_FA } from "./result-strings";

const enBase = {
  mainMenu: "Main menu", joinAdventure: "Join the Adventure!", howToPlay: "How to Play",
  slogan: "Life is a game full of excitement. Play well and enjoy it before Game Over!",
  comingSoon: "This part is not available yet.", language: "Language", settings: "Settings",
  statistics: "Statistics", achievements: "Achievements", exit: "Exit",
  offline: "Offline", playVsBot: "Play vs Bot", you: "You", bot: "Bot", coins: "Coins",
  card: "Card", suddenDeath: "Tie-break card", typeWord: "Type your word", submit: "Submit", quit: "Quit",
  quitConfirm: "Quit the match? A quit counts as a loss.", yes: "Yes, quit", no: "Keep playing",
  loading: "Entering the castle…", notEnough: "Not enough coins to enter Offline.",
  loadFailed: "The word bank could not be loaded. No coins were charged.",
  back: "Main menu", playAgain: "Play again", entryFee: "Entry fee",
  won: "You won!", lost: "The bot won.", draw: "It's a draw.", quitLoss: "You quit: counted as a loss.",
  finalScore: "Final score", noAnswer: "No one answered", answered: "answered",
  lastCard: "Last card", accepted: "Accepted",
  EMPTY_WORD: "Type a word first.", WRONG_LETTER: "The word must start with the card's letter.",
  NOT_IN_CATEGORY: "That word is not accepted for this category.",
  STALE_CARD: "That card was already decided.", CARD_EXPIRED: "Time is up for this card.",
  MATCH_FINISHED: "The match is over.",
  vsScreen: "Offline match: you versus the Bot", vsStart: "Start Game", vsBack: "Back to main menu", vsHome: "Home", leave: "Leave",
};

const en = { ...enBase, ...SETTINGS_EN, ...LOADING_EN, ...WHEEL_EN, ...ART_EN, ...RESULT_EN, ...SHOP_EN, ...FREE_EN, ...DAILY_EN, ...ACH_EN, ...VIP_EN, ...LB_EN };
export type StringKey = keyof typeof en;

const faBase: Record<keyof typeof enBase, string> = {
  mainMenu: "منوی اصلی", joinAdventure: "به ماجراجویی بپیوندید!", howToPlay: "راهنمای بازی",
  slogan: "زندگی بازی‌ای پر از هیجان است. خوب بازی کن و قبل از پایان بازی لذت ببر!",
  comingSoon: "این بخش هنوز در دسترس نیست.", language: "زبان", settings: "تنظیمات",
  statistics: "آمار", achievements: "دستاوردها", exit: "خروج",
  offline: "آفلاین", playVsBot: "بازی با ربات", you: "شما", bot: "ربات", coins: "سکه",
  card: "کارت", suddenDeath: "کارت تساوی‌شکن", typeWord: "کلمه را بنویسید", submit: "ثبت", quit: "خروج از مسابقه",
  quitConfirm: "از مسابقه خارج می‌شوید؟ خروج یعنی باخت.", yes: "بله، خروج", no: "ادامه بازی",
  loading: "در حال ورود به قلعه…", notEnough: "سکه کافی برای ورود به آفلاین ندارید.",
  loadFailed: "بانک کلمات بارگذاری نشد. هیچ سکه‌ای کم نشد.",
  back: "منوی اصلی", playAgain: "بازی دوباره", entryFee: "هزینه ورود",
  won: "شما برنده شدید!", lost: "ربات برنده شد.", draw: "مسابقه مساوی شد.", quitLoss: "شما خارج شدید: باخت ثبت شد.",
  finalScore: "نتیجه نهایی", noAnswer: "کسی پاسخ نداد", answered: "پاسخ داد",
  lastCard: "کارت قبلی", accepted: "پذیرفته شد",
  EMPTY_WORD: "ابتدا یک کلمه بنویسید.", WRONG_LETTER: "کلمه باید با حرف کارت شروع شود.",
  NOT_IN_CATEGORY: "این کلمه برای این دسته پذیرفته نیست.",
  STALE_CARD: "این کارت قبلاً تعیین تکلیف شده است.", CARD_EXPIRED: "زمان این کارت تمام شد.",
  MATCH_FINISHED: "مسابقه تمام شده است.",
  vsScreen: "مسابقه آفلاین: شما در برابر ربات", vsStart: "شروع بازی", vsBack: "بازگشت به منوی اصلی", vsHome: "خانه", leave: "ترک بازی",
};

const fa: Record<StringKey, string> = { ...faBase, ...SETTINGS_FA, ...LOADING_FA, ...WHEEL_FA, ...ART_FA, ...RESULT_FA, ...SHOP_FA, ...FREE_FA, ...DAILY_FA, ...ACH_FA, ...VIP_FA, ...LB_FA };

export const STRINGS: Record<"fa" | "en", Record<StringKey, string>> = { fa, en };

/** Text lookup for a language; unknown codes fall back to English. Error codes from the engine are valid keys too. */
export const makeT = (lang: LanguageCode) => (key: string): string =>
  (STRINGS[lang === "fa" ? "fa" : "en"] as Record<string, string>)[key] ?? key;

export const isRtl = (lang: LanguageCode): boolean => lang === "fa" || lang === "ar";
