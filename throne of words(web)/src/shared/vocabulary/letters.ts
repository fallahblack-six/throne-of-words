/**
 * Letters that count as the SAME letter for cards and answers.
 * Persian: alef (U+0627) and alef-madda (U+0622) are one letter - "اهو" and "آهو" are both accepted
 * on that card, and the card always shows alef-madda (U+0622).
 */
export const FA_ALEF = "\u0627";
export const FA_ALEF_MADDA = "\u0622";

export function canonicalLetter(language: string, letter: string): string {
  if (language === "fa" && letter === FA_ALEF) return FA_ALEF_MADDA;
  return letter;
}
