import type { WalletBalance } from "../../shared/economy";
import type { PendingSpin, Prize, WheelService } from "../../shared/wheel";
import type { LanguageCode } from "../../shared/vocabulary";
import { el } from "./dom";
import { pos, REF_H, REF_W, type Rect } from "./layout";
import { isRtl, makeT } from "./strings";
import { at, DISC, ICONS, SEG_LABELS, SPIN_MS, targetRotation, W_BACK, W_COINS, W_COUNTER, W_CUPS, W_DIAMONDS, W_FA_PLATES, W_NAME, W_SPIN } from "./wheel-layout";

export interface WheelScreenOptions {
  readonly lang: LanguageCode;
  readonly service: WheelService;
  readonly freeSpinsPerDay: number;
  readonly balance: () => Promise<WalletBalance>;
  readonly onBack: () => void;
}

const art = (): string => new URL(`${import.meta.env.BASE_URL}assets/desktop/wheel-bg.webp`, document.baseURI).href;
const num = (n: number, lang: LanguageCode): string => n.toLocaleString(lang === "fa" ? "fa-IR" : "en-US");

/** A piece of the approved art (icon) shown at any size: background crop of the same image. */
export function artCrop(r: Rect, cls: string): HTMLElement {
  const w = r.x1 - r.x0, h = r.y1 - r.y0;
  return el("div", { class: cls, "aria-hidden": "true", style: `aspect-ratio:${w}/${h};background:url(${art()}) ${(r.x0 / (REF_W - w)) * 100}% ${(r.y0 / (REF_H - h)) * 100}% / ${(REF_W / w) * 100}% ${(REF_H / h) * 100}% no-repeat` });
}

/** Wheel of Fortune: approved art as background; rotating disc, live counters and real buttons on top. */
export function buildWheelScreen(o: WheelScreenOptions): { root: HTMLElement; dispose: () => void } {
  const t = makeT(o.lang);
  const rtl = isRtl(o.lang);
  const dir = rtl ? "rtl" : "ltr";
  const plate = (r: Rect, cls: string, text = ""): HTMLElement => el("div", { class: `wl ${cls}`, style: at(r) }, text);
  const coins = plate(W_COINS, "wl-bal"), diamonds = plate(W_DIAMONDS, "wl-bal"), cups = plate(W_CUPS, "wl-bal");
  const counter = el("div", { class: "wl wl-count", style: at(W_COUNTER), "aria-live": "polite" });
  const d = DISC.x1 - DISC.x0;
  const disc = el("div", { class: "wl-disc", style: `${at(DISC)};background:url(${art()}) ${(DISC.x0 / (REF_W - d)) * 100}% ${(DISC.y0 / (REF_H - d)) * 100}% / ${(REF_W / d) * 100}% ${(REF_H / d) * 100}% no-repeat` },
    ...(o.lang === "fa" ? SEG_LABELS.map(([k, x0, y0, x1, y1, gold]) => el("div", { class: `wl-seg${gold ? " gold" : ""}`, dir: "rtl",
      style: `left:${(x0 / d) * 100}%;top:${(y0 / d) * 100}%;width:${((x1 - x0) / d) * 100}%;height:${((y1 - y0) / d) * 100}%` }, t(k))) : []));
  const toast = el("div", { class: "toast", role: "status", "aria-live": "polite" });
  const spinBtn = el("button", { class: "hot wl-spin", style: at(W_SPIN), "aria-label": t("spinNow"), title: t("spinNow") }) as HTMLButtonElement;
  const modal = el("div", { class: "overlay wl-modal hidden", dir });
  let rotation = 0, spinning = false, timer: number | undefined, fallback: number | undefined;

  const say = (key: string): void => {
    toast.textContent = t(key); toast.classList.add("show");
    window.clearTimeout(timer); timer = window.setTimeout(() => toast.classList.remove("show"), 2600);
  };
  const refresh = async (): Promise<void> => {
    const b = await o.balance();
    coins.textContent = num(b.coins, o.lang); diamonds.textContent = num(b.diamonds, o.lang); cups.textContent = num(b.cups, o.lang);
    counter.textContent = `${num(o.service.freeLeft(), o.lang)} / ${num(o.freeSpinsPerDay, o.lang)}`;
    spinBtn.disabled = spinning || !modal.classList.contains("hidden");
    spinBtn.classList.toggle("off", o.service.freeLeft() === 0 && !o.service.state().pending);
  };

  const prizeView = (p: Prize): HTMLElement => el("div", { class: "wl-prize wl-pop" }, artCrop(ICONS[p.kind], "wl-icon"),
    el("strong", {}, `${num(p.amount, o.lang)} ${t(p.kind === "coins" ? "coins" : "diamonds")}`));

  const showPrize = (s: PendingSpin): void => {
    const collect = el("button", { class: "gbtn", disabled: s.fromChest }, t("collect")) as HTMLButtonElement;
    collect.addEventListener("click", async () => {
      if (collect.disabled) return;
      collect.disabled = true; // one click = one claim; the service also refuses a second claim
      await o.service.claim(s.id);
      modal.classList.add("hidden"); modal.replaceChildren();
      await refresh();
    });
    const body = el("div", { class: "wl-body" });
    const panel = el("div", { class: "mpanel pop wl-panel" }, el("h2", {}, t(s.fromChest ? "chestWon" : "youWon")), body, el("div", { class: "row" }, collect));
    if (s.fromChest) {
      const chest = artCrop(ICONS.chest, "wl-icon wl-chest");
      body.append(chest, el("p", { class: "muted" }, t("chestOpening")));
      window.setTimeout(() => { chest.classList.add("open"); }, 300);
      window.setTimeout(() => { body.replaceChildren(el("div", { class: "wl-burst" }), prizeView(s.prize)); collect.disabled = false; }, 1700);
    } else body.append(prizeView(s.prize));
    modal.replaceChildren(panel); modal.classList.remove("hidden");
    void refresh();
  };

  const land = (s: PendingSpin): void => {
    if (!spinning) return;
    spinning = false; window.clearTimeout(fallback);
    showPrize(s);
  };

  spinBtn.addEventListener("click", () => {
    if (spinning || !modal.classList.contains("hidden")) return;
    const res = o.service.spin(); // the prize is decided and saved here, before any animation
    if (!res.ok) { say("noSpins"); return; }
    spinning = true; spinBtn.disabled = true;
    rotation = targetRotation(rotation, res.spin.segment, 4 + Math.floor(Math.random() * 3), (Math.random() - 0.5) * 36);
    disc.style.transition = `transform ${SPIN_MS}ms cubic-bezier(.12,.78,.16,1)`;
    disc.style.transform = `rotate(${rotation}deg)`;
    disc.addEventListener("transitionend", () => land(res.spin), { once: true });
    fallback = window.setTimeout(() => land(res.spin), SPIN_MS + 400);
    void refresh();
  });

  const stage = el("div", { class: "stage wl-stage", role: "region", "aria-label": t("wheelTitle") },
    el("h1", { class: "sr-only" }, t("wheelTitle")), disc,
    ...(o.lang === "fa" ? W_FA_PLATES.map(([k, x0, y0, x1, y1, size, bg]) => el("div", { class: "fa-plate", dir: "rtl", "aria-hidden": "true",
      style: `${Object.entries(pos({ x0, y0, x1, y1 })).map(([a, v]) => `${a}:${v}`).join(";")};font-size:${size}cqw;background:${bg}` }, el("span", {}, t(k)))) : []),
    plate(W_NAME, "wl-name", t("player")), coins, diamonds, cups, counter, spinBtn,
    el("button", { class: "pill-how wl-back", style: at(W_BACK), onclick: o.onBack }, t("stBack")),
    modal, toast);
  const root = el("div", { class: "dk", style: `--bg:url(${art()})` }, stage);

  // A spin decided before a refresh or a closed tab is shown again (same prize, no new draw, no extra spin used).
  const pending = o.service.state().pending;
  if (pending) {
    rotation = targetRotation(0, pending.segment, 0, 0);
    disc.style.transform = `rotate(${rotation}deg)`;
    showPrize(pending);
  }
  void refresh();
  return { root, dispose: () => { window.clearTimeout(timer); window.clearTimeout(fallback); } };
}
