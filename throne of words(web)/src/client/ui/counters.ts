import type { WalletBalance } from "../../shared/economy";
import { el } from "./dom";
import { pos, type Rect } from "./layout";

/** What a screen needs to show live balances. */
export interface WalletView { subscribe(listener: (b: WalletBalance) => void): () => void }

const KEYS = ["coins", "diamonds", "cups"] as const;

/** Live coin, diamond and cup numbers inside the top-bar plates of the art (Latin digits, as on the art). */
export function buildCounters(wallet: WalletView, rects: readonly Rect[]): { nodes: HTMLElement[]; dispose: () => void } {
  const nodes = KEYS.map((k, i) => el("div", { class: "bal", "data-balance": k, dir: "ltr", "aria-live": "polite",
    style: Object.entries(pos(rects[i]!)).map(([p, v]) => `${p}:${v}`).join(";") }));
  const dispose = wallet.subscribe((b) => KEYS.forEach((k, i) => {
    const text = String(b[k]);
    nodes[i]!.textContent = text;
    nodes[i]!.style.fontSize = `${text.length <= 4 ? 1.75 : text.length <= 6 ? 1.35 : 1}cqw`;
  }));
  return { nodes, dispose };
}
