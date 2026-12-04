import { useState, type ReactNode } from "react";
import { useSettings } from "../../state/settings";
import { copyText, gameLink, shareGame } from "../share";
import type { ScreenId } from "../screens";
import { RoyalPage } from "../screens/RoyalPage";
import { ArtWindow, SPECS, box, fit, fs, r } from "./ArtWindow";

type Status = { kind: "ok" | "warn"; text: string } | null;

/** Real sharing of the game link: Web Share API when available, otherwise copy; the link is always visible and selectable. */
export function useShare() {
  const { t } = useSettings();
  const [status, setStatus] = useState<Status>(null);
  const link = gameLink();
  const copy = async () => setStatus((await copyText(link)) ? { kind: "ok", text: t("shareCopied") } : { kind: "warn", text: t("shareManualCopy") });
  const share = async () => {
    const res = await shareGame({ title: t("shareTitle"), text: t("shareText"), url: link });
    if (res === "copied") setStatus({ kind: "ok", text: t("shareCopied") });
    else if (res === "manual") setStatus({ kind: "warn", text: t("shareManualCopy") });
    else setStatus(null);
  };
  return { link, status, copy, share };
}

/** "Invite your friends to play Throne of Words!" with the game name highlighted. */
const Invite = ({ text }: { text: string }): ReactNode => {
  const parts = text.split("Throne of Words");
  return <>{parts.map((p, i) => <span key={i}>{p}{i < parts.length - 1 && <b className="aw-hl" dir="ltr">Throne of Words</b>}</span>)}</>;
};

export function ShareWindow({ go }: { go: (s: ScreenId) => void }) {
  const { t } = useSettings();
  const { link, status, copy, share } = useShare();
  return (
    <ArtWindow spec={SPECS.share} title={t("setShare")} testId="share-window" go={go}>
      <h2 className="aw-txt" style={box(r(805, 262, 1320, 340))}><span className="aw-gold" style={fs(fit(62, t("shareHeading"), 18))}>{t("shareHeading")}</span></h2>
      <p className="aw-txt aw-white" style={{ ...box(r(815, 350, 1310, 470)), ...fs(42) }}><span><Invite text={t("shareInvite")} /></span></p>
      <div className="aw-field" style={box(r(830, 520, 1320, 600))}>
        <input className="aw-input" readOnly value={link} aria-label={t("shareLinkLabel")} onFocus={(e) => e.currentTarget.select()} />
      </div>
      <p className={`aw-msg${status?.kind === "warn" ? " warn" : ""}`} style={{ ...box(r(830, 612, 1320, 690)), ...fs(32) }} role="status">{status?.text}</p>
      <button type="button" className="aw-btn aw-gold-btn" style={{ ...box(r(255, 712, 745, 806)), ...fs(54) }} onClick={() => void copy()}>{t("shareCopyLink")}</button>
      <button type="button" className="aw-btn aw-purple-btn" style={{ ...box(r(790, 712, 1280, 806)), ...fs(54) }} onClick={() => void share()}>{t("shareNative")}</button>
    </ArtWindow>
  );
}

/** Portrait phones: compact royal panel with the same real actions. */
export function SharePanel({ go }: { go: (s: ScreenId) => void }) {
  const { t } = useSettings();
  const { link, status, copy, share } = useShare();
  return (
    <RoyalPage title={t("setShare")} onBack={() => go("settings")} testId="share-page">
      <h2 className="rp-name" style={{ fontSize: 22 }}>{t("shareHeading")}</h2>
      <p className="rp-lead" style={{ textAlign: "center" }}>{t("shareInvite")}</p>
      <div className="rp-form">
        <div className="rp-field">
          <label htmlFor="share-link">{t("shareLinkLabel")}</label>
          <input id="share-link" readOnly value={link} dir="ltr" onFocus={(e) => e.currentTarget.select()} />
        </div>
        <button type="button" className="sm-btn sm-save rp-submit" onClick={() => void copy()}><b>{t("shareCopyLink")}</b></button>
        <button type="button" className="sm-btn rp-submit" onClick={() => void share()}><b>{t("shareNative")}</b></button>
        <p className={status?.kind === "warn" ? "rp-warn" : "rp-note"} role="status">{status?.text}</p>
      </div>
    </RoyalPage>
  );
}
