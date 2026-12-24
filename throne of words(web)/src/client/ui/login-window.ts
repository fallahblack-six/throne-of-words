import type { LanguageCode } from "../../shared/vocabulary";
import { submitCredentials, type AuthError } from "../app/auth";
import { currentEmail, signOut } from "../app/supabase";
import { el } from "./dom";
import { pos } from "./layout";
import { asset } from "./settings-parts";
import { isRtl, makeT } from "./strings";

/**
 * Coordinates are those of the new window reference (1536 x 1024). Its frame sits in the old frame's place
 * on the unchanged settings art; two flat columns were widened by GROW so that it fits without distortion.
 */
const S = 0.671, GROW = 493;
const fx = (x: number): number => (x < 485 ? x : x < 1045 ? x + GROW / 2 : x + GROW);
const rect = (x0: number, y0: number, x1: number, y1: number): string =>
  Object.entries(pos({ x0: 344 + (x0 - 283) * S, y0: 186 + y0 * S, x1: 344 + (x1 - 283) * S, y1: 186 + y1 * S })).map(([k, v]) => `${k}:${v}`).join(";");
const box = (x0: number, y0: number, x1: number, y1: number): string => rect(fx(x0), y0, fx(x1), y1);
const size = (px: number): string => `font-size:${(px * S / 1672) * 100}cqw`;

export const loginArt = (): string => asset("windows", "login-window");

export function buildLoginWindow(lang: LanguageCode, onClose: () => void): HTMLElement[] {
  const t = makeT(lang), dir = isRtl(lang) ? "rtl" : "ltr";
  const text = (cls: string, rect: string, px: number, value: string): HTMLElement =>
    el("span", { class: `lw ${cls}`, style: `${rect};${size(px)}`, dir }, value);
  const msg = el("div", { class: "lw lw-msg", style: `${box(420, 240, 1115, 306)};${size(32)}`, role: "status", dir });
  const say = (cls: string, key: string): void => { msg.append(el("span", { class: cls, role: cls === "err" ? "alert" : "status" }, t(key))); };
  const input = (name: "email" | "password", rect: string, label: string, hint: string): HTMLInputElement =>
    el("input", { class: "aw-input", style: `${rect};${size(36)}`, name, type: name, placeholder: hint, autocomplete: name === "email" ? "email" : "current-password", dir: "ltr", "aria-label": label });
  const email = input("email", rect(515, 345, fx(1150), 427), t("fieldEmail"), t("emailAddress"));
  const pass = input("password", rect(515, 450, fx(1055), 533), t("fieldPassword"), t("fieldPassword"));
  const eye = el("button", { type: "button", class: "aw-eye", style: box(1062, 462, 1140, 522), "aria-label": t("showPassword"), "aria-pressed": "false", onclick: () => {
    const show = pass.type === "password"; pass.type = show ? "text" : "password"; eye.setAttribute("aria-pressed", String(show)); eye.setAttribute("aria-label", t(show ? "hidePassword" : "showPassword"));
  } });
  // the eye drawing is part of the art; this is only its hit area

  let busy = false;
  const run = async (e?: Event, mode: "signin" | "signup" = "signin"): Promise<void> => {
    e?.preventDefault();
    if (busy) return;
    busy = true;
    const res = await submitCredentials({ email: email.value, password: pass.value }, mode);
    busy = false;
    msg.replaceChildren();
    if (res.ok) { say("warn", res.confirm ? "authConfirm" : "authDone"); if (!res.confirm) await showAccount(false); }
    else if (res.reason === "invalid") res.errors.forEach((er: AuthError) => say("err", er === "email" ? "errEmail" : "errPassword"));
    else say("warn", res.reason === "rejected" ? "authRejected" : res.reason === "offline" ? "authOffline" : "authUnavailable");
  };
  const link = el("p", { class: "aw-link aw-white", style: `${box(430, 812, 1108, 868)};${size(34)}`, dir }, el("span", {}, t("noAccount")),
    el("button", { type: "button", onclick: () => void run(undefined, "signup") }, t("tabRegister")));
  /** When signed in, the bottom line becomes the account and a sign-out button. */
  const showAccount = async (announce = true): Promise<void> => {
    const who = await currentEmail();
    if (!who) return;
    if (announce) { msg.replaceChildren(); say("warn", "authDone"); }
    link.replaceChildren(el("bdi", {}, who), el("button", { type: "button", onclick: () => void signOut().then((ok) => {
      if (!ok) return;
      msg.replaceChildren(); say("warn", "authOut"); pass.value = "";
      link.replaceChildren(...signedOut);
    }) }, t("signOut")));
  };
  const signedOut = [...link.childNodes];
  void showAccount();
  [email, pass].forEach((i) => i.addEventListener("input", () => msg.replaceChildren()));
  const hit = (rect: string, label: string, onclick: () => void): HTMLElement => el("button", { type: "button", class: "aw-hit", style: rect, "aria-label": label, onclick });

  return [el("form", { class: "aw-form", novalidate: true, onsubmit: (e) => void run(e) },
    text("lw-title", box(560, 90, 980, 200), 100, t("loginTitle")),
    text("lw-white", box(420, 245, 1115, 298), 42, t("signInSub")),
    email, pass, eye,
    el("button", { type: "submit", class: "aw-hit", style: box(502, 550, 1033, 646), "aria-label": t("loginTitle"), "data-testid": "login-submit" }),
    text("lw-dark", box(502, 550, 1033, 646), 58, t("loginTitle")),
    text("lw-white", box(736, 650, 800, 698), 36, t("orWord")),
    text("lw-white lw-google", box(706, 708, 930, 788), 31, t("googleContinue")),
    hit(box(592, 698, 944, 798), t("googleContinue"), () => { msg.replaceChildren(); say("warn", "googleSoon"); }),
    link,
    text("lw-gold", box(755, 898, 930, 962), 52, t("stBack")),
    hit(box(578, 882, 978, 978), t("stBack"), onClose),
    hit(box(1108, 90, 1220, 205), t("close"), onClose),
    msg)];
}
