/** Loading screen texts, Persian and English. */
export const LOADING_EN = {
  loadingText: "Loading...",
  tip1: "Tip: Find the right word before time runs out!", tip2: "Tip: Each round gives you a letter and a category.",
  tip3: "Tip: Your word must start with the letter of the round.", tip4: "Tip: You can change sound and language in Settings.",
} as const;
export const LOADING_FA: Record<keyof typeof LOADING_EN, string> = {
  loadingText: "در حال بارگذاری...",
  tip1: "نکته: کلمه درست را پیش از تمام شدن زمان پیدا کنید!", tip2: "نکته: در هر دور یک حرف و یک دسته به شما داده می‌شود.",
  tip3: "نکته: کلمه شما باید با حرف همان دور شروع شود.", tip4: "نکته: صدا و زبان را از بخش تنظیمات تغییر دهید.",
};
