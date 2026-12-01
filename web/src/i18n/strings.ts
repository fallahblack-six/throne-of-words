import type { LanguageCode } from "../vocabulary/types";

const en = {
  onlineRace: "Online Race",
  offlineMode: "Offline Mode",
  dailyChallenge: "Daily Challenge",
  dailyMiniGame: "Daily Mini Game",
  wheelHouse: "Wheel House",
  rewards: "Rewards",
  lockedWords: "Locked Words",
  vip: "VIP",
  shop: "Shop",
  friends: "Friends",
  profile: "Profile",
  settings: "Settings",
  home: "Home",
  back: "Back",
  language: "Language",
  music: "Music",
  sound: "Sound effects",
  on: "On",
  off: "Off",
  available: "Available",
  pending: "Pending",
  pendingNote: "No vocabulary yet. Not implemented.",
  words: "words",
  notBuilt: "This section is not built yet.",
  needsSpec: "Its rules and values need your approved specification before they can be built.",
  plannedIn: "Planned for",
  phase: "Phase",
  coins: "Coins",
  gems: "Gems",
  trophies: "Trophies",
  loading: "Loading...",
} as const;

export type StringKey = keyof typeof en;

const fa: Record<StringKey, string> = {
  onlineRace: "مسابقه آنلاین",
  offlineMode: "حالت آفلاین",
  dailyChallenge: "چالش روزانه",
  dailyMiniGame: "مینی‌گیم روزانه",
  wheelHouse: "گردونه شانس",
  rewards: "جوایز",
  lockedWords: "کلمات قفل‌شده",
  vip: "وی‌آی‌پی",
  shop: "فروشگاه",
  friends: "دوستان",
  profile: "پروفایل",
  settings: "تنظیمات",
  home: "خانه",
  back: "بازگشت",
  language: "زبان",
  music: "موسیقی",
  sound: "افکت‌های صوتی",
  on: "روشن",
  off: "خاموش",
  available: "فعال",
  pending: "در انتظار",
  pendingNote: "هنوز واژگان ندارد. پیاده‌سازی نشده است.",
  words: "کلمه",
  notBuilt: "این بخش هنوز ساخته نشده است.",
  needsSpec: "قوانین و مقادیر آن به مشخصات تأییدشده شما نیاز دارد.",
  plannedIn: "برنامه‌ریزی‌شده برای",
  phase: "فاز",
  coins: "سکه",
  gems: "جواهر",
  trophies: "جام‌ها",
  loading: "در حال بارگذاری...",
};

const TABLE: Partial<Record<LanguageCode, Record<StringKey, string>>> = { en, fa };
export const STRING_TABLES = { en, fa } as const;

/** Languages without a translation (Turkish, Arabic: pending) fall back to English. */
export function translate(lang: LanguageCode, key: StringKey): string {
  return (TABLE[lang] ?? en)[key];
}
