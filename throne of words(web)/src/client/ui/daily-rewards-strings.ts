/** Texts of the Daily Rewards page, Persian and English. (The title, "Back" and "Player" come from the shared keys.) */
export const DAILY_EN = {
  drDay: "Day {n}", drClaim: "Claim", drClaimed: "Claimed", drLocked: "Locked",
  drComeBack: "Come back tomorrow for your next reward!", drReady: "Your reward for today is ready!",
  drDone: "Reward added to your wallet.", drNotReady: "Today's reward is already claimed.",
  drLockedMsg: "This day is not available yet.", drWalletFail: "The wallet could not be updated. Try again.",
  drCoins: "{n} coins", drDiamonds: "{n} diamonds",
};
export const DAILY_FA: Record<keyof typeof DAILY_EN, string> = {
  drDay: "روز {n}", drClaim: "دریافت", drClaimed: "دریافت شد", drLocked: "قفل",
  drComeBack: "فردا برای جایزه بعدی برگردید!", drReady: "جایزه امروز شما آماده است!",
  drDone: "جایزه به کیف پول اضافه شد.", drNotReady: "جایزه امروز قبلاً دریافت شده است.",
  drLockedMsg: "این روز هنوز باز نشده است.", drWalletFail: "کیف پول به‌روزرسانی نشد. دوباره تلاش کنید.",
  drCoins: "{n} سکه", drDiamonds: "{n} الماس",
};
