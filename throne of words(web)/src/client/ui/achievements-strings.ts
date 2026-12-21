/** Texts of the Achievements page, Persian and English. (The page title uses the shared `achievements` key, Back uses `stBack`.) */
export const ACH_EN = {
  achName_wordWarrior: "Word Warrior", achName_wordMaster: "Word Master", achName_rich: "Wealthy", achName_loyalPlayer: "Loyal Player",
  achName_tournamentChampion: "Tournament Champion", achName_diamondHunter: "Diamond Hunter", achName_competitor: "Competitor", achName_categoryExpert: "Category Expert",
  achDesc_wordWarrior: "Matches won", achDesc_wordMaster: "Valid words made", achDesc_rich: "Coins collected", achDesc_loyalPlayer: "Days you entered the game",
  achDesc_tournamentChampion: "Trophies earned", achDesc_diamondHunter: "Diamonds collected", achDesc_competitor: "Matches played", achDesc_categoryExpert: "Different categories used",
  achInProgress: "In progress", achClaim: "Claim reward", achReceived: "Received",
  achDone: "Reward added to your wallet.", achNotReady: "This reward is not ready yet.", achWalletFail: "The wallet could not be updated. Try again.",
  achReward: "Reward: {n} {kind}", achKindCoins: "coins", achKindDiamonds: "diamonds", achProgressLabel: "{a} of {b}",
} as const;
export const ACH_FA: Record<keyof typeof ACH_EN, string> = {
  achName_wordWarrior: "جنگجوی کلمات", achName_wordMaster: "استاد واژگان", achName_rich: "ثروتمند", achName_loyalPlayer: "بازیکن وفادار",
  achName_tournamentChampion: "قهرمان مسابقات", achName_diamondHunter: "شکارچی الماس", achName_competitor: "رقابت‌جو", achName_categoryExpert: "متخصص دسته‌ها",
  achDesc_wordWarrior: "تعداد بردها در مسابقات", achDesc_wordMaster: "ساخت کلمات معتبر", achDesc_rich: "جمع‌آوری سکه", achDesc_loyalPlayer: "ورود به بازی در روزهای مختلف",
  achDesc_tournamentChampion: "کسب جام", achDesc_diamondHunter: "جمع‌آوری الماس", achDesc_competitor: "تعداد مسابقات انجام شده", achDesc_categoryExpert: "ساخت کلمات در دسته‌های مختلف",
  achInProgress: "در حال پیشرفت", achClaim: "دریافت جایزه", achReceived: "دریافت شد",
  achDone: "جایزه به کیف پول اضافه شد.", achNotReady: "این جایزه هنوز آماده نیست.", achWalletFail: "کیف پول به‌روزرسانی نشد. دوباره تلاش کنید.",
  achReward: "جایزه: {n} {kind}", achKindCoins: "سکه", achKindDiamonds: "الماس", achProgressLabel: "{a} از {b}",
};
export const achKey = (id: string, prefix: "achName" | "achDesc"): string => `${prefix}_${id}`;
