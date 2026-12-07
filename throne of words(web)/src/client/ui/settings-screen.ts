import { ROOM_CATALOG } from "../../shared/rooms/room-catalog";
import type { LanguageCode } from "../../shared/vocabulary";
import { submitCredentials, type AuthError } from "../app/auth";
import { DEFAULT_SETTINGS, sanitizeSettings, type Settings } from "../app/settings-store";
import { copyText, gameLink, shareGame } from "../app/share";
import { el } from "./dom";
import { asset, AVAILABLE, at, HUB, ICON, LANG_SLOTS, svg } from "./settings-parts";
import { box, CROPS, cq, fit, fitCrop, FRAME_CLOSE, FRAME_CONTENT, FRAME_LEFT, FRAME_RIGHT, fs, H, r, W, type CropId } from "./settings-layout";
import { isRtl, makeT } from "./strings";
import type { Rect } from "./layout";

export type SettingsView = "hub" | "sound" | "language" | "login" | "about" | "share" | "guide";

export interface SettingsOptions {
  readonly lang: LanguageCode;
  readonly settings: Settings;
  readonly view?: SettingsView;
  /** During a match the language cannot change (the word bank is already loaded). */
  readonly lockLanguage?: boolean;
  /** Live-applies an unsaved sound draft; null = back to the saved settings. */
  readonly onPreview: (draft: Settings | null) => void;
  readonly onSave: (s: Settings) => void;
  readonly onLanguage: (code: LanguageCode) => void;
  readonly onClose: () => void;
  readonly onHome: () => void;
}

/**
 * Settings: one royal frame (the approved Sound frame) that never changes. The hub and every section
 * (Sound, Language, Login, About, Share, Game Guide) only replace the content of its centre panel.
 */
export function buildSettingsScreen(o: SettingsOptions): HTMLElement {
  let lang = o.lang;
  let view: SettingsView = o.view ?? "hub";
  let draft: Settings = o.settings;
  let saved = o.settings;
  let t = makeT(lang);

  const stage = el("div", { class: "stage set-stage", role: "region", dir: "ltr" });
  const root = el("div", { class: "dk", tabindex: -1, style: `--bg:url(${asset("desktop", "settings-frame")});--edge-l:url(${asset("desktop", "menu-edge-left")});--edge-r:url(${asset("desktop", "menu-edge-right")});--edge-t:url(${asset("desktop", "menu-edge-top")});--edge-b:url(${asset("desktop", "menu-edge-bottom")})` }, stage);

  const leaveSound = (): void => { o.onPreview(null); };
  const go = (v: SettingsView): void => { if (view === "sound" && v !== "sound") leaveSound(); view = v; render(); };
  const close = (): void => { if (view === "sound") leaveSound(); o.onClose(); };
  const home = (): void => { if (view === "sound") leaveSound(); o.onHome(); };
  const up = (): void => (view === "hub" ? close() : go("hub"));

  const plate = (rect: Rect, icon: keyof typeof ICON, label: string, onclick: () => void, hint?: string): HTMLElement =>
    el("button", { class: "hot hot-join aw-plate", style: at(rect), "aria-label": hint ? `${label} - ${hint}` : label, onclick },
      svg(ICON[icon]), el("span", { class: "aw-gold" }, label));

  /** Reference interior scaled to fit the frame, with soft edges that melt into it; children are placed in reference pixels. */
  const inner = (id: CropId, ...children: (Node | string)[]): HTMLElement => {
    const c = CROPS[id];
    const { rect, scale } = fitCrop(c.crop);
    return el("div", { class: "aw-inner", style: at(rect) },
      el("div", { class: "aw-stage", style: `left:${cq(-c.crop.x0 * scale)};top:${cq(-c.crop.y0 * scale)};width:${cq(W * scale)};height:${cq(H * scale)}` },
        el("img", { class: "aw-art", src: asset("windows", c.art), alt: "", draggable: false }), ...children));
  };
  const txt = (rect: Rect, cls: string, style: string, ...c: (Node | string)[]): HTMLElement => el("p", { class: `aw-txt ${cls}`, style: `${box(rect)};${style}` }, ...c);
  const area = (cls: string, ...c: (Node | string)[]): HTMLElement => el("div", { class: `aw-area ${cls}`, style: at(FRAME_CONTENT), dir: isRtl(lang) ? "rtl" : "ltr" }, ...c);

  /* ---------------- hub ---------------- */
  const hubView = (): HTMLElement => area("hub-grid", ...HUB.map((i) => {
    const locked = i.id === "language" && !!o.lockLanguage;
    return el("button", { class: "hub-btn", "data-item": i.id, disabled: locked, title: locked ? t("langLocked") : t(i.sub), onclick: () => go(i.id) },
      el("span", { class: "hub-ico" }, svg(ICON[i.icon])), el("span", { class: "hub-txt" }, el("b", {}, t(i.label)), el("small", {}, locked ? t("langLocked") : t(i.sub))));
  }));

  /* ---------------- sound ---------------- */
  const soundView = (): HTMLElement => {
    const toast = el("p", { class: "st-toast", role: "status" });
    const rows: { key: "sound" | "effectsVolume" | "music" | "musicVolume"; label: string; hint: string; kind: "toggle" | "slider" }[] = [
      { key: "sound", label: "gameSound", hint: "gameSoundHint", kind: "toggle" }, { key: "effectsVolume", label: "effectsVolume", hint: "effectsVolumeHint", kind: "slider" },
      { key: "music", label: "music", hint: "musicHint", kind: "toggle" }, { key: "musicVolume", label: "musicVolume", hint: "musicVolumeHint", kind: "slider" },
    ];
    const set = (patch: Partial<Settings>): void => { toast.textContent = ""; draft = sanitizeSettings({ ...draft, ...patch }); o.onPreview(draft); };
    const list = el("ul", { class: "st-rows" }, ...rows.map((row) => {
      const text = el("div", { class: "st-text" }, el("strong", {}, t(row.label)), el("small", {}, t(row.hint)));
      if (row.kind === "toggle") {
        const b = el("button", { class: "st-toggle", role: "switch", "aria-label": t(row.label), "aria-checked": String(draft[row.key]), onclick: () => {
          set({ [row.key]: !draft[row.key] } as Partial<Settings>); b.setAttribute("aria-checked", String(draft[row.key])); b.classList.toggle("is-on", draft[row.key] as boolean); out.textContent = draft[row.key] ? "ON" : "OFF";
        } }, el("span", { class: "st-toggle-text" }), el("span", { class: "st-knob" }));
        const out = b.firstElementChild as HTMLElement;
        out.textContent = draft[row.key] ? "ON" : "OFF"; b.classList.toggle("is-on", draft[row.key] as boolean);
        return el("li", { class: "st-row" }, text, b);
      }
      const val = el("output", {}, `${draft[row.key]}%`);
      const rng = el("input", { class: "st-range", type: "range", min: 0, max: 100, step: 1, value: String(draft[row.key]), "aria-label": t(row.label), style: `--v:${draft[row.key]}%` });
      rng.addEventListener("input", () => { const v = Number(rng.value); set({ [row.key]: v } as Partial<Settings>); val.textContent = `${draft[row.key]}%`; rng.style.setProperty("--v", `${draft[row.key]}%`); });
      return el("li", { class: "st-row" }, text, el("div", { class: "st-slide" }, rng, val));
    }));
    toastRef = toast;
    return area("st-area", list, toast);
  };
  let toastRef: HTMLElement | null = null;
  const save = (): void => { saved = draft; o.onSave(draft); if (toastRef) toastRef.textContent = t("saved"); };
  const reset = (): void => { draft = { ...DEFAULT_SETTINGS }; saved = draft; o.onPreview(draft); o.onSave(draft); render(); if (toastRef) toastRef.textContent = t("saved"); };

  /* ---------------- language ---------------- */
  const languageView = (): HTMLElement => inner("language",
    txt(r(525, 250, 1010, 310), "aw-lead", `${fs(fit(46, t("chooseLanguage"), 20))};white-space:nowrap`, t("chooseLanguage")),
    ...LANG_SLOTS.map((s) => {
      const pending = !AVAILABLE.has(s.code);
      const on = lang === s.code;
      return el("button", { class: `aw-lang${on ? " on" : ""}`, style: box(s.at), disabled: pending || !!o.lockLanguage, "aria-pressed": String(on), "data-lang": s.code,
        title: o.lockLanguage ? t("langLocked") : "", onclick: () => { lang = s.code as LanguageCode; t = makeT(lang); o.onLanguage(lang); render(); } },
        el("img", { src: asset("windows", `flag-${s.code}`), alt: "", draggable: false }),
        el("span", { class: "nm", dir: s.dir }, el("b", {}, s.name), ...(pending ? [el("small", {}, t("aboutLangPending"))] : [])),
        ...(on ? [svg('<path d="M3 13l5.5 5.5L21 6" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>')] : []));
    }));

  /* ---------------- login ---------------- */
  const loginView = (): HTMLElement => {
    const msg = el("div", { class: "aw-msg", style: `${box(r(388, 664, 1146, 800))};${fs(28)}`, role: "status" });
    const email = el("input", { class: "aw-input", style: `${box(r(515, 346, 1150, 425))};${fs(40)}`, name: "email", type: "email", placeholder: t("emailAddress"), autocomplete: "email", dir: "ltr", "aria-label": t("fieldEmail") });
    const pass = el("input", { class: "aw-input", style: `${box(r(515, 450, 1058, 531))};${fs(40)}`, name: "password", type: "password", placeholder: t("fieldPassword"), autocomplete: "current-password", dir: "ltr", "aria-label": t("fieldPassword") });
    const eye = el("button", { type: "button", class: "aw-eye", style: box(r(1062, 458, 1140, 524)), "aria-label": t("showPassword"), "aria-pressed": "false", onclick: () => {
      const show = pass.type === "password"; pass.type = show ? "text" : "password"; eye.setAttribute("aria-pressed", String(show)); eye.setAttribute("aria-label", t(show ? "hidePassword" : "showPassword"));
    } }, svg(ICON.eye));
    let busy = false;
    const run = async (e?: Event): Promise<void> => {
      e?.preventDefault();
      if (busy) return;
      busy = true;
      const res = await submitCredentials({ email: email.value, password: pass.value });
      busy = false;
      msg.replaceChildren();
      if (res.ok === false && res.reason === "invalid") res.errors.forEach((er: AuthError) => msg.append(el("span", { class: "err", role: "alert" }, t(er === "email" ? "errEmail" : "errPassword"))));
      else if (res.ok === false) msg.append(el("span", { class: "warn" }, t("authUnavailable")));
      else home();
    };
    [email, pass].forEach((i) => i.addEventListener("input", () => msg.replaceChildren()));
    const form = el("form", { class: "aw-form", novalidate: true, onsubmit: (e) => void run(e) }, email, pass, eye,
      el("button", { type: "submit", class: "aw-hit", style: box(r(502, 550, 1033, 646)), "aria-label": t("loginTitle"), "data-testid": "login-submit" }),
      el("span", { class: "aw-txt aw-btn-txt", style: `${box(r(502, 550, 1033, 646))};${fs(fit(66, t("loginTitle"), 7))}` }, t("loginTitle")), msg,
      el("p", { class: "aw-link aw-white", style: `${box(r(448, 812, 1090, 870))};${fs(40)}`, dir: isRtl(lang) ? "rtl" : "ltr" }, el("span", {}, t("noAccount")),
        el("button", { type: "button", onclick: () => void run() }, t("tabRegister"))));
    return inner("login", txt(r(480, 245, 1055, 298), "aw-white", `${fs(fit(46, t("signInSub"), 22))};white-space:nowrap`, t("signInSub")), form);
  };

  /* ---------------- about ---------------- */
  const aboutView = (): HTMLElement => inner("about",
    txt(r(775, 345, 1335, 470), "aw-white", `${fs(34)};font-weight:600`, t("aboutTagline")),
    el("div", { class: "aw-txt", style: `${box(r(1010, 530, 1295, 655))};flex-direction:column;gap:.3cqw` }, el("span", { class: "aw-gold", style: fs(38) }, t("aboutDevelopedBy")), el("b", { class: "aw-white", style: `${fs(70)};line-height:1` }, "F.BLACK")),
    el("p", { class: "aw-pill aw-white", style: `${box(r(440, 688, 1100, 764))};${fs(40)}` }, "Pair of Six Games Studio"));

  /* ---------------- share ---------------- */
  const shareView = (): HTMLElement => {
    const link = gameLink();
    const status = el("p", { class: "aw-msg", style: `${box(r(830, 612, 1320, 690))};${fs(32)}`, role: "status" });
    const say = (kind: "ok" | "warn", key: string): void => { status.className = `aw-msg${kind === "warn" ? " warn" : ""}`; status.textContent = t(key); };
    const parts = t("shareInvite").split("Throne of Words");
    const invite = el("span", {}, ...parts.flatMap((p, i) => (i < parts.length - 1 ? [p, el("b", { class: "aw-hl", dir: "ltr" }, "Throne of Words")] : [p])));
    return inner("share",
      el("h2", { class: "aw-txt", style: box(r(805, 262, 1320, 340)) }, el("span", { class: "aw-gold", style: fs(fit(62, t("shareHeading"), 18)) }, t("shareHeading"))),
      el("p", { class: "aw-txt aw-white", style: `${box(r(815, 350, 1310, 470))};${fs(42)}` }, invite),
      el("div", { class: "aw-field", style: box(r(830, 520, 1320, 600)) },
        el("input", { class: "aw-input", readonly: true, value: link, "aria-label": t("shareLinkLabel"), onfocus: (e) => (e.currentTarget as HTMLInputElement).select() })),
      status,
      el("button", { type: "button", class: "aw-btn aw-gold-btn", style: `${box(r(255, 712, 745, 806))};${fs(54)}`, onclick: () => void copyText(link).then((ok) => say(ok ? "ok" : "warn", ok ? "shareCopied" : "shareManualCopy")) }, t("shareCopyLink")),
      el("button", { type: "button", class: "aw-btn aw-purple-btn", style: `${box(r(790, 712, 1280, 806))};${fs(54)}`, onclick: () => void shareGame({ title: t("shareTitle"), text: t("shareText"), url: link }).then((res) => {
        if (res === "copied") say("ok", "shareCopied"); else if (res === "manual") say("warn", "shareManualCopy"); else status.textContent = "";
      }) }, t("shareNative")));
  };

  /* ---------------- guide ---------------- */
  const guideView = (): HTMLElement => {
    const card = (h: string, p: string, extra?: HTMLElement): HTMLElement => el("article", { class: "gw-card" }, el("h2", {}, t(h)), el("p", {}, t(p)), ...(extra ? [extra] : []));
    const rooms = el("ul", { class: "gw-rooms" }, ...ROOM_CATALOG.map((room) => el("li", {}, el("span", {}, room.displayName), el("small", {}, t(room.id === "offline" ? "guideNow" : "guideSoon")))));
    return area("gw", card("guideGoalH", "guideGoal"), card("guideTurnH", "guideTurn"), card("guideLangH", "guideLang"), card("guideRoomsH", "guideRoomsNote", rooms), card("guideSettingsH", "guideSettings"));
  };

  const TITLES: Record<SettingsView, string> = { hub: "settings", sound: "setSound", language: "language", login: "loginTitle", about: "aboutTitle", share: "setShare", guide: "guideTitle" };

  function render(): void {
    t = makeT(lang);
    document.documentElement.lang = lang; document.documentElement.dir = isRtl(lang) ? "rtl" : "ltr";
    toastRef = null;
    const content = view === "hub" ? hubView() : view === "sound" ? soundView() : view === "language" ? languageView() : view === "login" ? loginView() : view === "about" ? aboutView() : view === "share" ? shareView() : guideView();
    const [leftPlate, rightPlate] = view === "sound"
      ? [plate(FRAME_LEFT, "reset", t("reset"), reset, t("resetHint")), plate(FRAME_RIGHT, "save", t("save"), save, t("saveHint"))]
      : [plate(FRAME_LEFT, "back", t("stBack"), up), plate(FRAME_RIGHT, "home", t("home"), home)];
    stage.setAttribute("aria-label", t(TITLES[view]));
    stage.replaceChildren(
      el("div", { class: "vext vext-t", "aria-hidden": "true" }), el("div", { class: "vext vext-b", "aria-hidden": "true" }),
      el("h1", { class: "sr-only" }, t(TITLES[view])),
      el("button", { class: "hot hot-top", style: at(FRAME_CLOSE), "aria-label": t("close"), onclick: up }),
      content, leftPlate, rightPlate);
    void saved; void H;
  }

  root.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Escape") { e.stopPropagation(); up(); } });
  render();
  queueMicrotask(() => root.focus());
  return root;
}
