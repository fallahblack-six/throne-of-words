import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { StringKey } from "../../i18n/strings";
import { useSettings } from "../../state/settings";
import { LANGUAGES } from "../../vocabulary/languages";
import { deskImg } from "../desktop/assets";
import { pos, type Rect } from "../desktop/layout";
import { copyText, gameLink, shareGame } from "../share";
import type { ScreenId } from "../screens";
import "../desktop/desktop.css";
import "./settings.css";
import "./pages.css";

/** Geometry of the approved reference (1672 x 941): the real buttons sit exactly on the art. */
const R = {
  sound: { x0: 435, y0: 355, x1: 818, y1: 458 },
  language: { x0: 855, y0: 355, x1: 1237, y1: 458 },
  login: { x0: 435, y0: 488, x1: 818, y1: 591 },
  about: { x0: 855, y0: 488, x1: 1237, y1: 591 },
  share: { x0: 435, y0: 621, x1: 818, y1: 724 },
  guide: { x0: 855, y0: 621, x1: 1237, y1: 724 },
  close: { x0: 1222, y0: 257, x1: 1314, y1: 349 },
  back: { x0: 668, y0: 762, x1: 1005, y1: 862 },
  toast: { x0: 560, y0: 728, x1: 1110, y1: 758 },
} satisfies Record<string, Rect>;

type Item = "sound" | "language" | "login" | "about" | "share" | "guide";
/** Fixed order: left column / right column, three rows. */
const ITEMS: { id: Item; label: StringKey; sub: StringKey; icon: ReactNode }[] = [
  { id: "sound", label: "setSound", sub: "setSoundSub", icon: <svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9H3z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg> },
  { id: "language", label: "language", sub: "setLanguageSub", icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></svg> },
  { id: "login", label: "setLogin", sub: "setLoginSub", icon: <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.5" /><path d="M3.5 21c0-5 3.8-8 8.5-8s8.5 3 8.5 8z" /></svg> },
  { id: "about", label: "setAbout", sub: "setAboutSub", icon: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><path d="M12 10.5v6M12 7v1.8" stroke="#3a1270" strokeWidth="2.4" strokeLinecap="round" /></svg> },
  { id: "share", label: "setShare", sub: "setShareSub", icon: <svg viewBox="0 0 24 24"><circle cx="18" cy="5.5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="18.5" r="3" /><path d="M8.5 10.5l7-4M8.5 13.5l7 4" stroke="currentColor" strokeWidth="1.8" /></svg> },
  { id: "guide", label: "setGuide", sub: "setGuideSub", icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13C17 4 14 4.5 12 6zM12 6v13" /></svg> },
];

const ROUTE: Record<Exclude<Item, "share">, ScreenId> = { sound: "sound", language: "language", login: "login", about: "about", guide: "guide" };

export function SettingsHub({ go, desktop }: { go: (s: ScreenId) => void; desktop: boolean }) {
  const { t, settings } = useSettings();
  const dir = LANGUAGES[settings.language].dir;
  const [msg, setMsg] = useState("");
  const [manual, setManual] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const flash = (m: string) => { setMsg(m); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setMsg(""), 2600); };
  const share = async () => {
    const r = await shareGame({ title: t("shareTitle"), text: t("shareText"), url: gameLink() });
    if (r === "copied") flash(t("shareCopied"));
    if (r === "manual") setManual(true);
  };
  const open = (id: Item) => (id === "share" ? void share() : go(ROUTE[id]));
  const back = () => go("menu");

  const dialog = manual && <ShareDialog onClose={() => setManual(false)} onCopied={() => { setManual(false); flash(t("shareCopied")); }} />;
  const bg = deskImg("settings-hub-bg");

  if (desktop) {
    const style = (r: Rect): CSSProperties => pos(r);
    return (
      <div className="dk" style={{ "--bg": `url(${bg})`, "--edge-l": `url(${deskImg("menu-edge-left")})`, "--edge-r": `url(${deskImg("menu-edge-right")})`, "--edge-t": `url(${deskImg("menu-edge-top")})`, "--edge-b": `url(${deskImg("menu-edge-bottom")})` } as CSSProperties}>
        <div className="stage" role="region" aria-label={t("settings")} data-testid="settings-hub-stage">
          <div className="vext vext-t" aria-hidden="true" />
          <div className="vext vext-b" aria-hidden="true" />
          <h1 className="sr-only">{t("settings")}</h1>
          <button type="button" className="hot hot-top" style={style(R.close)} onClick={back} aria-label={t("close")} />
          {ITEMS.map((i) => (
            <button key={i.id} type="button" className="hot hot-join" data-item={i.id} style={style(R[i.id])} onClick={() => open(i.id)} aria-label={t(i.label)} title={t(i.sub)} />
          ))}
          <button type="button" className="hot hot-join" style={style(R.back)} onClick={back} aria-label={t("back")} />
          <p className="st-toast" style={style(R.toast)} role="status" dir={dir}>{msg}</p>
          {dialog}
        </div>
      </div>
    );
  }

  return (
    <div className="sm" style={{ "--bg": `url(${bg})` } as CSSProperties} dir={dir}>
      <section className="sm-panel hub-panel" role="region" aria-label={t("settings")} data-testid="settings-hub-phone">
        <header className="sm-head">
          <h1>{t("settings")}</h1>
          <button type="button" className="sm-close" onClick={back} aria-label={t("close")}>×</button>
        </header>
        <ul className="hub-grid">
          {ITEMS.map((i) => (
            <li key={i.id}>
              <button type="button" className="hub-btn" data-item={i.id} aria-label={t(i.label)} title={t(i.sub)} onClick={() => open(i.id)}>
                <span className="hub-ico" aria-hidden="true">{i.icon}</span>
                <span className="hub-txt"><b>{t(i.label)}</b><small>{t(i.sub)}</small></span>
              </button>
            </li>
          ))}
        </ul>
        <p className="st-toast sm-toast" role="status">{msg}</p>
        <button type="button" className="sm-btn rp-back" onClick={back}><b>{t("back")}</b></button>
        {dialog}
      </section>
    </div>
  );
}

/** Shown only when the browser can neither share nor copy automatically: the link is visible and selectable. */
function ShareDialog({ onClose, onCopied }: { onClose: () => void; onCopied: () => void }) {
  const { t } = useSettings();
  const url = gameLink();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); input.current?.select(); }, []);
  const copy = async () => { if (await copyText(url)) onCopied(); else { input.current?.focus(); input.current?.select(); } };
  return (
    <div className="shd-back" role="dialog" aria-modal="true" aria-label={t("shareCopyTitle")}>
      <div className="shd">
        <h2>{t("shareCopyTitle")}</h2>
        <p>{t("shareCopyHint")}</p>
        <input ref={input} readOnly value={url} dir="ltr" aria-label={t("shareLinkLabel")} onFocus={(e) => e.currentTarget.select()} />
        <small>{t("shareManualCopy")}</small>
        <div className="shd-act">
          <button type="button" className="sm-btn sm-save" onClick={copy}><b>{t("shareCopy")}</b></button>
          <button type="button" className="sm-btn" onClick={onClose}><b>{t("shareDone")}</b></button>
        </div>
      </div>
    </div>
  );
}
