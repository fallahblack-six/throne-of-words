import { useId, useState, type FormEvent } from "react";
import type { StringKey } from "../../i18n/strings";
import { AUTH_AVAILABLE, submitAuth, type AuthError } from "../../state/auth";
import { useSettings } from "../../state/settings";
import type { ScreenId } from "../screens";
import { RoyalPage } from "./RoyalPage";

const ERR: Record<AuthError, StringKey> = { name: "errName", email: "errEmail", password: "errPassword", confirm: "errConfirm" };

/** Sign-in / create-account form. Validated for real, but no backend exists yet: it never pretends to sign anyone in. */
export function Login({ go }: { go: (s: ScreenId) => void }) {
  const { t } = useSettings();
  const uid = useId();
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<AuthError[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const [busy, setBusy] = useState(false);

  const change = (k: keyof typeof f, v: string) => { setF((o) => ({ ...o, [k]: v })); setUnavailable(false); };
  const pick = (m: "signin" | "register") => { setMode(m); setErrors([]); setUnavailable(false); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await submitAuth({ mode, ...f });
    setBusy(false);
    setErrors(r.ok === false && r.reason === "invalid" ? r.errors : []);
    setUnavailable(r.ok === false && r.reason === "unavailable");
    if (r.ok) go("menu");
  };

  const field = (k: keyof typeof f, err: AuthError, label: StringKey, type: string, autoComplete: string) => {
    const bad = errors.includes(err);
    return (
      <div className="rp-field">
        <label htmlFor={`${uid}-${k}`}>{t(label)}</label>
        <input id={`${uid}-${k}`} name={k} type={type} value={f[k]} autoComplete={autoComplete} required
          dir={k === "email" || k === "password" || k === "confirm" ? "ltr" : undefined}
          aria-invalid={bad} aria-describedby={bad ? `${uid}-${k}-e` : undefined}
          onChange={(e) => change(k, e.currentTarget.value)} />
        {bad && <p className="rp-err" id={`${uid}-${k}-e`} role="alert">{t(ERR[err])}</p>}
      </div>
    );
  };

  return (
    <RoyalPage title={t("loginTitle")} onBack={() => go("settings")} testId="login-page">
      <div className="rp-tabs" role="tablist">
        {(["signin", "register"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} className={mode === m ? "on" : ""} onClick={() => pick(m)}>
            {t(m === "signin" ? "tabSignIn" : "tabRegister")}
          </button>
        ))}
      </div>
      <form className="rp-form" onSubmit={submit} noValidate>
        {mode === "register" && field("name", "name", "fieldName", "text", "nickname")}
        {field("email", "email", "fieldEmail", "email", "email")}
        {field("password", "password", "fieldPassword", "password", mode === "signin" ? "current-password" : "new-password")}
        {mode === "register" && field("confirm", "confirm", "fieldConfirm", "password", "new-password")}
        <button type="submit" className="sm-btn sm-save rp-submit" disabled={busy}><b>{t(mode === "signin" ? "tabSignIn" : "tabRegister")}</b></button>
        {unavailable && <p className="rp-warn" role="status">{t("authUnavailable")}</p>}
        {!AUTH_AVAILABLE && !unavailable && <p className="rp-note">{t("authNote")}</p>}
      </form>
    </RoyalPage>
  );
}
