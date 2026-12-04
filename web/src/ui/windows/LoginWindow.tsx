import { useId, useState, type FormEvent } from "react";
import type { StringKey } from "../../i18n/strings";
import { submitCredentials, type AuthError } from "../../state/auth";
import { useSettings } from "../../state/settings";
import type { ScreenId } from "../screens";
import { ArtWindow, SPECS, box, fit, fs, r } from "./ArtWindow";

const ERR: Partial<Record<AuthError, StringKey>> = { email: "errEmail", password: "errPassword" };

const Eye = ({ off }: { off: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{off && <path d="M3 3l18 18" />}
  </svg>
);

/** Login window (approved reference). Real fields and buttons; no backend exists, so nothing is sent, stored or faked. */
export function LoginWindow({ go }: { go: (s: ScreenId) => void }) {
  const { t } = useSettings();
  const uid = useId();
  const [f, setF] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<AuthError[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const [busy, setBusy] = useState(false);

  const change = (k: keyof typeof f, v: string) => { setF((o) => ({ ...o, [k]: v })); setUnavailable(false); };
  const run = async (e?: FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    const res = await submitCredentials(f);
    setBusy(false);
    setErrors(res.ok === false && res.reason === "invalid" ? res.errors : []);
    setUnavailable(res.ok === false && res.reason === "unavailable");
    if (res.ok) go("menu");
  };

  return (
    <ArtWindow spec={SPECS.login} title={t("loginTitle")} testId="login-window" go={go}>
      <p className="aw-txt aw-white" style={{ ...box(r(480, 245, 1055, 298)), ...fs(fit(46, t("signInSub"), 22)), whiteSpace: "nowrap" }}>{t("signInSub")}</p>
      <form className="aw-form" onSubmit={run} noValidate>
        <input className="aw-input" style={{ ...box(r(515, 346, 1150, 425)), ...fs(40) }} name="email" type="email" value={f.email} placeholder={t("emailAddress")}
          autoComplete="email" dir="ltr" aria-label={t("fieldEmail")} aria-invalid={errors.includes("email")} aria-describedby={`${uid}-msg`}
          onChange={(e) => change("email", e.currentTarget.value)} />
        <input className="aw-input" style={{ ...box(r(515, 450, 1058, 531)), ...fs(40) }} name="password" type={show ? "text" : "password"} value={f.password} placeholder={t("fieldPassword")}
          autoComplete="current-password" dir="ltr" aria-label={t("fieldPassword")} aria-invalid={errors.includes("password")} aria-describedby={`${uid}-msg`}
          onChange={(e) => change("password", e.currentTarget.value)} />
        <button type="button" className="aw-eye" style={box(r(1062, 458, 1140, 524))} aria-label={t(show ? "hidePassword" : "showPassword")} aria-pressed={show} onClick={() => setShow((v) => !v)}><Eye off={!show} /></button>
        <button type="submit" className="aw-hit" style={box(r(502, 550, 1033, 646))} disabled={busy} aria-label={t("loginTitle")} data-testid="login-submit" />
        <span className="aw-txt" style={{ ...box(r(680, 562, 868, 632)), ...fs(66), color: "#4a2200", fontWeight: 900, textShadow: "0 0.12cqw 0 rgba(255,244,190,.8)", fontFamily: "Palatino Linotype, Georgia, Tahoma, serif" }} aria-hidden="true">{t("loginTitle")}</span>
        <div className="aw-msg" style={{ ...box(r(388, 664, 1146, 800)), ...fs(34) }} id={`${uid}-msg`} role="status">
          {errors.map((e) => <span key={e} className="err" role="alert">{t(ERR[e]!)}</span>)}
          {unavailable && <span className="warn">{t("authUnavailable")}</span>}
        </div>
        <p className="aw-link aw-white" style={{ ...box(r(448, 812, 1090, 870)), ...fs(40) }}>
          <span>{t("noAccount")}</span>
          <button type="button" onClick={() => void run()} disabled={busy}>{t("tabRegister")}</button>
        </p>
      </form>
    </ArtWindow>
  );
}
