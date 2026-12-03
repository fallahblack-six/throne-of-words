/** The public link of the game: the current page without the #/route part. */
export function gameLink(loc: Pick<Location, "origin" | "pathname" | "search"> = window.location): string {
  return `${loc.origin}${loc.pathname}${loc.search}`;
}

export type ShareResult = "shared" | "copied" | "cancelled" | "manual";

/** Copy text with the async Clipboard API, falling back to a hidden textarea. Returns false when both fail. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* fall through to the legacy path */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch { return false; }
}

/**
 * Real sharing of the game link: the Web Share API when the browser has it, otherwise copy to the clipboard.
 * "manual" = neither worked, the UI must show the link so the player can copy it by hand.
 */
export async function shareGame(data: { title: string; text: string; url: string }): Promise<ShareResult> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share(data);
      return "shared";
    } catch (e) {
      if ((e as { name?: string })?.name === "AbortError") return "cancelled"; // player closed the share sheet
      /* share failed for another reason: try copying instead */
    }
  }
  return (await copyText(data.url)) ? "copied" : "manual";
}
