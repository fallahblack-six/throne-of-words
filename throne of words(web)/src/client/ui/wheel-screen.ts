import type { AvatarId } from "../../shared/player/avatar";
import { BACK_BUTTON, FACE, STAND, standIn, profileFace } from "./avatar-art";
import type { LanguageCode } from "../../shared/vocabulary";
import type { PendingSpin, Prize, SpinMethod, WheelConfig, WheelFace, WheelService } from "../../shared/wheel";
import type { WordLockService } from "../../shared/words/lock";
import { artText, artUrl } from "./art-text";
import { buildCounters, type WalletView } from "./counters";
import { el } from "./dom";
import { pos, WHEEL_BALANCES, type Rect } from "./layout";
import { isRtl, makeT } from "./strings";
import { DISC, HUB, SEGMENT_DEG, shuffled, SPIN_MS, targetRotation, W_BACK, W_BUTTONS, W_NAME, W_STATUS } from "./wheel-layout";

export interface WheelScreenOptions {
  readonly lang: LanguageCode;
  readonly avatar: AvatarId;
  readonly service: WheelService;
  readonly config: WheelConfig;
  readonly words: WordLockService;
  readonly wallet: WalletView;
  readonly onBack: () => void;
}

const at = (r: Rect): string => Object.entries(pos(r)).map(([k, v]) => `${k}:${v}`).join(";");
const icon = (name: string): HTMLElement => el("img", { src: `./assets/desktop/wheel/${name}.webp`, alt: "" });

/** Wheel of Fortune: approved art, an 8-segment disc drawn live from the rules, three spin buttons. */
export function buildWheelScreen(o: WheelScreenOptions): { root: HTMLElement; dispose: () => void } {
  const t = makeT(o.lang);
  const dir = isRtl(o.lang) ? "rtl" : "ltr";
  const num = (n: number): string => n.toLocaleString(o.lang === "fa" ? "fa-IR" : "en-US");
  const counters = buildCounters(o.wallet, WHEEL_BALANCES);
  const order = { free: shuffled(o.config.free, Math.random), paid: shuffled(o.config.paid, Math.random) };
  const timers: number[] = [];
  const later = (fn: () => void, ms: number): number => { const id = window.setTimeout(fn, ms); timers.push(id); return id; };
  let rotation = 0, spinning = false, shown: WheelFace = "free";

  const look = (p: Prize): [string, string] => {
    if (p.kind === "coins") return ["coins", num(p.amount)];
    if (p.kind === "diamonds") return ["diamonds", num(p.amount)];
    if (p.kind === "respin") return ["respin", t("spinAgain")];
    if (p.kind === "clearAll") return ["broom", t("cleanAll")];
    return "hours" in p && p.hours === 1 ? ["hourglass", t("clean1h")] : ["broom", t("clean24h")];
  };
  const prizeName = (p: Prize): string =>
    p.kind === "coins" ? `${num(p.amount)} ${t("shopCoins")}` : p.kind === "diamonds" ? `${num(p.amount)} ${t("diamonds")}` : look(p)[1];

  const disc = el("div", { class: "w8-disc", style: at(DISC) });
  let items: HTMLElement[] = [];
  const turn = (ms: number): void => {
    const tr = ms ? `transform ${ms}ms cubic-bezier(.12,.78,.16,1)` : "none";
    disc.style.transition = tr; disc.style.transform = `rotate(${rotation}deg)`;
    // icons and numbers stay upright, as on the art
    for (const i of items) { i.style.transition = tr; i.style.transform = `translate(-50%,-50%) rotate(${-rotation}deg)`; }
  };
  const draw = (face: WheelFace): void => {
    shown = face;
    items = order[face].map((p, k) => {
      const [name, label] = look(p), a = (k * SEGMENT_DEG * Math.PI) / 180;
      return el("div", { class: "w8-item", dir, "data-prize": p.id, style: `left:${50 + 34 * Math.sin(a)}%;top:${50 - 34 * Math.cos(a)}%` }, icon(name), el("span", {}, label));
    });
    disc.replaceChildren(...items); turn(0);
  };

  const toast = el("div", { class: "toast shop-toast", role: "status", "aria-live": "polite" });
  let toastTimer = 0;
  const say = (key: string): void => {
    toast.textContent = t(key); toast.classList.add("show");
    window.clearTimeout(toastTimer); toastTimer = later(() => toast.classList.remove("show"), 2600);
  };
  const modal = el("div", { class: "overlay wl-modal hidden", dir });
  const open = (...content: HTMLElement[]): void => { modal.replaceChildren(el("div", { class: "mpanel pop" }, ...content)); modal.classList.remove("hidden"); };
  const close = (): void => { modal.classList.add("hidden"); modal.replaceChildren(); };
  const btn = (key: string, onclick: () => void, cls = "gbtn"): HTMLElement => el("button", { class: cls, onclick }, t(key));

  const status = el("div", { class: "pl w8-status", dir, style: at(W_STATUS), "aria-live": "polite" });
  const buttons = W_BUTTONS.map(([method, box, , count]) => ({
    method,
    button: el("button", { class: "hot w8-btn", "data-method": method, style: at(box), "aria-label": t(method === "free" ? "freeSpin" : method === "ad" ? "watchAd" : "paidSpin"), onclick: () => press(method) }) as HTMLButtonElement,
    count: el("div", { class: "pl w8-count", dir: "ltr", style: at(count) }),
  }));

  const refresh = (): void => {
    const next = o.service.next(), idle = !spinning && modal.classList.contains("hidden");
    for (const b of buttons) {
      const left = o.service.left(b.method);
      b.count.textContent = `${left} / ${b.method === "free" ? 2 : 1}`;
      b.button.disabled = !idle || next !== b.method;
      b.button.classList.toggle("off", left === 0);
      b.button.classList.toggle("wait", left > 0 && next !== b.method);
    }
    const until = o.words.pausedUntil(), lines: string[] = [];
    if (next === null) lines.push(t("noSpins"));
    if (o.service.state().bonus) lines.push(t("hasCredit"));
    if (until) lines.push(`${t("pausedUntil")} ${new Date(until).toLocaleString(o.lang === "fa" ? "fa-IR" : "en-US", { weekday: "short", hour: "2-digit", minute: "2-digit" })}`);
    status.textContent = lines.join(" • ");
    status.classList.toggle("hidden", lines.length === 0);
  };

  const showPrize = (s: PendingSpin): void => {
    void o.service.settle(); // coins and diamonds reach the wallet as soon as the wheel stops
    const [name] = look(s.prize);
    const finish = (deleteWords: boolean, again = false): void => {
      close();
      void o.service.claim(s.id, deleteWords).then(() => {
        const next = o.service.next();
        const face: WheelFace = next === "paid" ? "paid" : "free";
        if (face !== shown) { rotation = 0; draw(face); }
        refresh();
        const bonus = o.service.state().bonus;
        if (again && bonus) start(bonus, false);
      });
    };
    const head = [el("h2", {}, t("youWon")), el("div", { class: "w8-prize" }, icon(name), el("strong", {}, prizeName(s.prize)))];
    if (s.prize.kind === "clearAll") {
      open(...head, el("p", {}, t("confirmClean")), el("div", { class: "row" }, btn("yesDelete", () => finish(true)), btn("noKeep", () => finish(false), "gbtn alt")));
    } else if (s.prize.kind === "respin") open(...head, el("div", { class: "row" }, btn("spinNow", () => finish(false, true))));
    else open(...head, el("div", { class: "row" }, btn("collect", () => finish(false))));
    refresh();
  };

  const start = (method: SpinMethod, cleared: boolean): void => {
    const res = o.service.spin(method, cleared);
    if (!res.ok) { say(res.reason === "needs_payment" ? "paySoon" : "noSpins"); refresh(); return; }
    const spin = res.spin;
    if (spin.face !== shown) { rotation = 0; draw(spin.face); }
    spinning = true;
    rotation = targetRotation(rotation, order[spin.face].findIndex((p) => p.id === spin.prize.id), 5, (Math.random() - 0.5) * 30);
    void disc.offsetWidth; // start the transition from the current angle
    turn(SPIN_MS);
    later(() => { spinning = false; showPrize(spin); }, SPIN_MS + 100);
    refresh();
  };

  /** No ad network yet: a clearly labelled test ad stands in for it. */
  const testAd = (): void => {
    let left = 5;
    const text = el("p", {});
    let tick = 0;
    const step = (): void => {
      text.textContent = `${t("testAd")} ${num(left)}`;
      if (left-- === 0) { close(); start("ad", true); return; }
      tick = later(step, 1000);
    };
    open(el("h2", {}, t("watchAd")), text, el("div", { class: "row" }, btn("cancel", () => { window.clearTimeout(tick); close(); refresh(); }, "gbtn alt")));
    step(); refresh();
  };

  function press(method: SpinMethod): void {
    if (spinning || !modal.classList.contains("hidden") || o.service.next() !== method) return;
    if (method === "ad" && !o.service.state().bonus) testAd();
    else start(method, false); // paid without payment or a bonus is refused by the rules
  }

  const stage = el("div", { class: "stage", role: "region", "aria-label": t("wheelTitle") },
    profileFace(o.avatar, FACE.wheel),
    el("h1", { class: "sr-only" }, t("wheelTitle")),
    disc, el("img", { class: "w8-hub", src: "./assets/desktop/wheel/hub.webp", alt: "", style: at(HUB) }),
    ...artText(o.lang, "wheel"),
    el("div", { class: "pl shop-name", style: at(W_NAME) }, t("player")),
    ...counters.nodes,
    ...buttons.flatMap((b) => [b.button, b.count]),
    status,
    el("button", { class: "hot coin-back", style: at(W_BACK), "aria-label": t("stBack"), onclick: o.onBack }),
    modal, toast);
  stage.prepend(...standIn(o.avatar, artUrl("wheel", o.lang), STAND.wheel, [BACK_BUTTON, [{ x0: 488, y0: 130, x1: 1196, y1: 850 }, 360]]));
  const root = el("div", { class: "dk", style: `--bg:url(${artUrl("wheel", o.lang)})` }, stage);

  const pending = o.service.state().pending;
  draw(pending?.face ?? (o.service.next() === "paid" ? "paid" : "free"));
  if (pending) { // decided before a refresh: same prize, no new draw
    rotation = targetRotation(0, order[pending.face].findIndex((p) => p.id === pending.prize.id), 0, 0);
    turn(0); showPrize(pending);
  }
  refresh();
  return { root, dispose: () => { void o.service.settle(); timers.forEach((id) => window.clearTimeout(id)); counters.dispose(); } };
}
