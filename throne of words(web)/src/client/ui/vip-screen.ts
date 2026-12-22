import vipJson from "../../../data/config/vip.json";
import type { LanguageCode } from "../../shared/vocabulary";
import { buyVip, type PaymentProvider, type VipProduct } from "../../shared/vip";
import type { CleanReward, WordLockService } from "../../shared/words/lock";
import { buildCounters, type WalletView } from "./counters";
import { el } from "./dom";
import { pos, type Rect } from "./layout";
import { isRtl, makeT } from "./strings";

export interface VipOptions {
  readonly lang: LanguageCode;
  readonly words: WordLockService;
  readonly payments: PaymentProvider;
  readonly wallet: WalletView;
  readonly onBack: () => void;
}

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const at = (b: Rect): string => Object.entries(pos(b)).map(([k, v]) => `${k}:${v}`).join(";");
const BALANCES = [r(1196, 38, 1294, 72), r(1412, 38, 1472, 72), r(1578, 38, 1640, 72)];
const CARDS = [
  { key: "vipH1", title: r(62, 350, 372, 394), desc: r(42, 420, 394, 496), price: r(92, 512, 344, 572), buy: r(68, 588, 368, 655), label: r(195, 596, 330, 646) },
  { key: "vipH24", title: r(470, 350, 758, 394), desc: r(450, 420, 776, 496), price: r(498, 512, 738, 572), buy: r(475, 588, 758, 655), label: r(600, 596, 730, 646) },
  { key: "vipAll", title: r(872, 350, 1124, 394), desc: r(830, 420, 1154, 476), price: r(882, 512, 1108, 572), buy: r(856, 588, 1135, 655), label: r(995, 596, 1125, 646) },
  { key: "vipBundle", title: r(330, 698, 885, 740), desc: r(330, 740, 885, 776), price: r(1010, 704, 1225, 766), buy: r(1292, 696, 1592, 774), label: r(1425, 704, 1565, 762) },
];
const ROWS: { kind: CleanReward; key: string; y: number }[] = [{ kind: "h1", key: "vipH1", y: 420 }, { kind: "h24", key: "vipH24", y: 503 }, { kind: "all", key: "vipAll", y: 587 }];
const NOTES = [r(104, 797, 420, 858), r(496, 797, 810, 858), r(894, 797, 1240, 858), r(1322, 797, 1640, 858)];

/** VIP page: the approved art behind live texts, three direct products, the combo pack and the stored wheel rewards. */
export function buildVipScreen(o: VipOptions): { root: HTMLElement; dispose: () => void } {
  const t = makeT(o.lang);
  const dir = isRtl(o.lang) ? "rtl" : "ltr";
  const locale = o.lang === "fa" ? "fa-IR" : "en-US";
  const num = (n: number): string => n.toLocaleString(locale);
  const counters = buildCounters(o.wallet, BALANCES);
  const products = vipJson.products as VipProduct[];
  const text = (cls: string, box: Rect, value: string): HTMLElement => el("div", { class: `pl vip-text ${cls}`, dir, style: at(box) }, value);

  const toast = el("div", { class: "toast shop-toast", role: "status", "aria-live": "polite", dir });
  let toastTimer = 0, busy = false;
  const say = (key: string): void => {
    toast.textContent = t(key); toast.classList.add("show");
    window.clearTimeout(toastTimer); toastTimer = window.setTimeout(() => toast.classList.remove("show"), 3000);
  };

  const modal = el("div", { class: "overlay wl-modal hidden", dir });
  const close = (): void => { modal.classList.add("hidden"); modal.replaceChildren(); };
  const ask = (kind: CleanReward, key: string): void => {
    modal.replaceChildren(el("div", { class: "mpanel pop" }, el("h2", {}, t(key)), el("p", {}, t("vipConfirm")),
      el("div", { class: "row" },
        el("button", { class: "gbtn", onclick: () => {
          if (modal.classList.contains("hidden")) return; // a double tap uses one reward only
          close(); const res = o.words.use(kind);
          if (res === "ok") say("vipDone"); else if (res === "nothing") say("vipNothing");
          refresh();
        } }, t("vipYes")),
        el("button", { class: "gbtn alt", onclick: close }, t("cancel")))));
    modal.classList.remove("hidden");
  };

  const buy = async (p: VipProduct): Promise<void> => {
    if (busy) return;
    busy = true;
    const res = await buyVip(o.payments, o.words, p);
    busy = false;
    say(res === "verified" || res === "duplicate" ? "vipDone" : res === "unavailable" ? "vipPayUnavailable" : "vipPayFailed");
    refresh();
  };

  const cards = CARDS.flatMap((c, i) => {
    const p = products[i]!;
    return [
      text("vip-title", c.title, t(c.key)), text("vip-desc", c.desc, t(`${c.key}Desc`)),
      el("div", { class: "pl vip-text vip-price", dir: "ltr", style: at(c.price) }, p.price),
      text("vip-buy", c.label, t("vipBuy")),
      el("button", { class: "hot", "data-product": p.id, style: at(c.buy), "aria-label": `${t("vipBuy")} ${t(c.key)} ${p.price}`, onclick: () => void buy(p) }),
    ];
  });

  const rows = ROWS.map((w) => {
    const count = text("vip-row", r(1286, w.y + 32, 1480, w.y + 62), "");
    const button = el("button", { class: "hot vip-select", "data-reward": w.kind, dir, style: at(r(1488, w.y - 2, 1628, w.y + 64)), onclick: () => ask(w.kind, w.key) }, t("vipSelect")) as HTMLButtonElement;
    return { ...w, count, button, nodes: [text("vip-row", r(1286, w.y + 2, 1480, w.y + 32), t(w.key)), count, button] };
  });

  const status = el("div", { class: "pl vip-status", dir, style: at(r(1130, 88, 1660, 130)), "aria-live": "polite" });
  const refresh = (): void => {
    for (const w of rows) {
      const n = o.words.stock(w.kind);
      w.count.textContent = `${t("vipCount")} ${num(n)}`;
      w.button.disabled = n === 0;
    }
    const until = o.words.pausedUntil();
    if (!until) status.textContent = t("vipInactive");
    else {
      const s = Math.ceil((until - Date.now()) / 1000);
      const two = (n: number): string => n.toLocaleString(locale, { minimumIntegerDigits: 2, useGrouping: false });
      const names = o.words.activeKinds().map((k) => t(ROWS.find((w) => w.kind === k)!.key)).join(" + ");
      status.textContent = `${names || t("vipActiveShort")} | ${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
    }
  };

  const art = new URL(`${import.meta.env.BASE_URL}assets/desktop/vip.webp`, document.baseURI).href;
  const stage = el("div", { class: "stage", role: "region", "aria-label": t("vipTitle") },
    el("h1", { class: "sr-only" }, t("vipTitle")),
    text("vip-title", r(640, 148, 1030, 192), t("vipTitle")),
    ...counters.nodes, ...cards,
    text("vip-title", r(1240, 346, 1512, 390), t("vipWheel")),
    ...rows.flatMap((w) => w.nodes),
    ...NOTES.map((box, i) => text("vip-note", box, t(`vipNote${i + 1}`))),
    text("vip-title", r(110, 866, 285, 924), t("vipBack")),
    el("button", { class: "hot coin-back", style: at(r(24, 862, 298, 928)), "aria-label": t("vipBack"), onclick: o.onBack }),
    status, modal, toast);
  const root = el("div", { class: "dk", style: `--bg:url(${art})` }, stage);
  refresh();
  const tick = window.setInterval(refresh, 1000);
  return { root, dispose: () => { window.clearInterval(tick); window.clearTimeout(toastTimer); counters.dispose(); } };
}
