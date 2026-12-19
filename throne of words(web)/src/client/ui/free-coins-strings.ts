/** Texts of the Free Coins page, Persian and English. (The title "Free Coins", "Back" and "Player" come from the shared keys.) */
export const FREE_EN = {
  fcGetOne: "Get {n} Free Coin", fcGetMany: "Get {n} Free Coins", fcEvery: "Every", fcMinutes: "{n} Minutes!",
  fcNext: "Next Free Reward:", fcClaim: "Claim Free Coin", fcWatch: "Watch Ads", fcAdsLeft: "Ads left: {n} / {max}",
  fcClaimed: "Free coins added to your wallet.", fcNotReady: "Not ready yet: wait for the timer.",
  fcClaimNotSet: "The free coin amount is not set yet.", fcWalletFail: "The wallet could not be updated. Try again.",
  fcClaimFirst: "Claim your free coin first.", fcNoAds: "No ads left until the next turn.",
  fcAdsOff: "Ads are not connected yet. No reward was given.", fcAdNotSet: "The ad reward is not set yet.", fcAdDone: "Ad reward added to your wallet.",
};
export const FREE_FA: Record<keyof typeof FREE_EN, string> = {
  fcGetOne: "{n} سکه رایگان بگیرید", fcGetMany: "{n} سکه رایگان بگیرید", fcEvery: "هر", fcMinutes: "{n} دقیقه!",
  fcNext: "پاداش رایگان بعدی:", fcClaim: "دریافت رایگان", fcWatch: "تماشای تبلیغات", fcAdsLeft: "تبلیغات باقی‌مانده: {n} از {max}",
  fcClaimed: "سکه رایگان به کیف پول اضافه شد.", fcNotReady: "هنوز آماده نیست؛ منتظر پایان زمان‌سنج بمانید.",
  fcClaimNotSet: "مقدار سکه رایگان هنوز تعیین نشده است.", fcWalletFail: "کیف پول به‌روزرسانی نشد. دوباره تلاش کنید.",
  fcClaimFirst: "ابتدا سکه رایگان خود را دریافت کنید.", fcNoAds: "تا نوبت بعدی تبلیغی باقی نمانده است.",
  fcAdsOff: "سیستم تبلیغات هنوز متصل نشده است. پاداشی داده نشد.", fcAdNotSet: "پاداش تبلیغ هنوز تعیین نشده است.", fcAdDone: "پاداش تبلیغ به کیف پول اضافه شد.",
};
