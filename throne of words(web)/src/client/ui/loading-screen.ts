import type { LanguageCode } from "../../shared/vocabulary";
import { FINISH_HOLD_MS, isLoadingDone, loadingProgress } from "../app/loading";
import { el } from "./dom";
import type { Rect } from "./layout";
import { r } from "./settings-layout";
import { asset, at } from "./settings-parts";
import { isRtl, makeT } from "./strings";

/** Geometry on the approved Loading art (1672 x 941). The bar track is redrawn live; the badge sits in the middle of it. */
export const LD_TITLE: Rect = r(488, 668, 1188, 738);
export const LD_BADGE: Rect = r(792, 760, 886, 806);
export const LD_LEFT: Rect = r(366, 761, 772, 799);
export const LD_RIGHT: Rect = r(908, 761, 1308, 799);
export const LD_TIP: Rect = r(578, 842, 1298, 892);
const TIP_MS = 2600;

/** Share of each bar half that is filled for a progress 0..1 (the badge hides the middle of the track). */
export function barFill(p: number): { left: number; right: number } {
  const lw = LD_LEFT.x1 - LD_LEFT.x0, rw = LD_RIGHT.x1 - LD_RIGHT.x0, px = Math.min(1, Math.max(0, p)) * (lw + rw);
  return { left: Math.min(1, px / lw), right: Math.min(1, Math.max(0, (px - lw) / rw)) };
}

export interface LoadingOptions<T> {
  readonly lang: LanguageCode;
  readonly minMs: number;
  /** The real work. `report(0..1)` is optional; without it the bar rises toward 85% until the work ends. */
  readonly task: (report: (fraction: number) => void) => Promise<T>;
  readonly onDone: (result: T) => void;
}

/** Loading screen: approved art, live bar and percent, rotating tips, never shorter than `minMs`. */
export function buildLoadingScreen<T>(o: LoadingOptions<T>): { root: HTMLElement; dispose: () => void } {
  const t = makeT(o.lang);
  const rtl = isRtl(o.lang);
  const tips = (["tip1", "tip2", "tip3", "tip4"] as const).map((k) => t(k));
  const fillL = el("i", { class: "ld-fill" }), fillR = el("i", { class: "ld-fill" });
  const pct = el("div", { class: "ld-pct", style: at(LD_BADGE), "aria-hidden": "true" }, "0%");
  const tip = el("p", { class: "ld-tip", style: at(LD_TIP), dir: rtl ? "rtl" : "ltr", "aria-hidden": "true" }, tips[0]!);
  const bar = el("div", { class: "ld-bar", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": 0, "aria-label": t("loadingText") },
    el("div", { class: "ld-half ld-l", style: at(LD_LEFT) }, fillL), el("div", { class: "ld-half ld-r", style: at(LD_RIGHT) }, fillR), pct);
  const stage = el("div", { class: "stage ld-stage", role: "region", "aria-label": t("loadingText") },
    el("p", { class: "ld-title aw-gold", style: at(LD_TITLE), "aria-live": "polite" }, t("loadingText")), bar, tip);
  const root = el("div", { class: "dk", style: `--bg:url(${asset("desktop", "loading-bg")})` }, stage);

  const start = performance.now();
  let real = 0, settled = false, result: T | undefined, finished = false, doneAt = 0, lastTip = 0, tipIdx = 0;
  const report = (f: number): void => { real = Math.max(real, Math.min(0.999, f)); };
  o.task(report).then((v) => { result = v; settled = true; real = 1; }, () => { settled = true; real = 1; });

  const tick = window.setInterval(() => {
    const el_ms = performance.now() - start;
    const cap = settled ? real : Math.min(real || 0.85, 0.85); // unreported work: rise to 85%, finish when it ends
    const p = loadingProgress(el_ms, cap, o.minMs);
    const { left, right } = barFill(p);
    fillL.style.width = `${left * 100}%`; fillR.style.width = `${right * 100}%`;
    fillL.classList.toggle("tip", left < 1); fillR.classList.toggle("tip", left >= 1 && right < 1);
    const n = Math.round(p * 100);
    pct.textContent = `${n}%`; bar.setAttribute("aria-valuenow", String(n));
    if (el_ms - lastTip > TIP_MS) { lastTip = el_ms; tipIdx = (tipIdx + 1) % tips.length; tip.classList.add("swap"); window.setTimeout(() => { tip.textContent = tips[tipIdx]!; tip.classList.remove("swap"); }, 200); }
    if (!finished && settled && isLoadingDone(el_ms, real, o.minMs)) {
      if (!doneAt) doneAt = el_ms;
      if (el_ms - doneAt >= FINISH_HOLD_MS) { finished = true; window.clearInterval(tick); o.onDone(result as T); }
    }
  }, 50);
  return { root, dispose: () => window.clearInterval(tick) };
}
