import { useEffect, useState, type ReactNode } from "react";
import { loadVocabulary, validEntries } from "../../vocabulary/loader";
import { useSettings } from "../../state/settings";
import { LANGUAGES } from "../../vocabulary/languages";
import type { LanguageCode } from "../../vocabulary/types";
import type { ScreenId } from "../screens";
import { RoyalPage } from "../screens/RoyalPage";
import { ArtWindow, SPECS, box, fit, fs, r, type Rect } from "./ArtWindow";

const flag = (c: LanguageCode) => new URL(`${import.meta.env.BASE_URL}assets/windows/flag-${c}.webp`, document.baseURI).href;
/** Same positions as the approved reference: English | Persian over Turkish | Arabic. */
const SLOTS: { code: LanguageCode; at: Rect }[] = [
  { code: "en", at: r(305, 380, 750, 532) },
  { code: "fa", at: r(805, 380, 1230, 532) },
  { code: "tr", at: r(305, 574, 750, 724) },
  { code: "ar", at: r(805, 574, 1230, 724) },
];

const Tick = (): ReactNode => (
  <svg className="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 13l5.5 5.5L21 6" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/** Language window (approved reference). Picking an available language really switches the game language. */
export function LanguageWindow({ go }: { go: (s: ScreenId) => void }) {
  const { t, settings, update } = useSettings();
  return (
    <ArtWindow spec={SPECS.language} title={t("language")} testId="language-window" go={go}>
      <p className="aw-txt" style={{ ...box(r(525, 250, 1010, 310)), ...fs(fit(46, t("chooseLanguage"), 20)), whiteSpace: "nowrap", fontStyle: "italic", color: "#fff1c2", textShadow: "0 0.2cqw 0.4cqw #000", fontFamily: "Palatino Linotype, Georgia, Tahoma, serif" }}>{t("chooseLanguage")}</p>
      {SLOTS.map(({ code, at }) => {
        const l = LANGUAGES[code];
        const pending = l.status === "pending";
        const on = settings.language === code;
        return (
          <button key={code} type="button" className={`aw-lang${on ? " on" : ""}`} style={box(at)} disabled={pending} aria-pressed={on} data-lang={code}
            onClick={() => update({ language: code })}>
            <img src={flag(code)} alt="" draggable={false} />
            <span className="nm" dir={l.dir}><b>{l.name}</b>{pending && <small>{t("aboutLangPending")}</small>}</span>
            {on && <Tick />}
          </button>
        );
      })}
    </ArtWindow>
  );
}

/** Portrait phones: compact royal panel with the same four real choices, plus the real word-bank size of each language. */
export function LanguagePanel({ go }: { go: (s: ScreenId) => void }) {
  const { t, settings, update } = useSettings();
  const [counts, setCounts] = useState<Partial<Record<LanguageCode, number>>>({});
  useEffect(() => {
    let alive = true;
    SLOTS.map((x) => LANGUAGES[x.code]).filter((l) => l.status === "available").forEach((l) =>
      loadVocabulary(l.code).then((v) => {
        const n = new Set(validEntries(v).map((e) => e.normalized)).size;
        if (alive) setCounts((c) => ({ ...c, [l.code]: n }));
      }));
    return () => { alive = false; };
  }, []);
  return (
    <RoyalPage title={t("language")} onBack={() => go("settings")} testId="language-page">
      <p className="rp-lead" style={{ textAlign: "center", fontStyle: "italic" }}>{t("chooseLanguage")}</p>
      <ul className="lp-list">
        {SLOTS.map(({ code }) => {
          const l = LANGUAGES[code];
          const pending = l.status === "pending";
          const on = settings.language === code;
          return (
            <li key={code}>
              <button type="button" className={`lp-btn${on ? " on" : ""}`} disabled={pending} aria-pressed={on} data-lang={code} onClick={() => update({ language: code })}>
                <img src={flag(code)} alt="" draggable={false} />
                <span className="nm" dir={l.dir}><b>{l.name}</b>{pending && <small>{t("pending")}</small>}</span>
                {on && <svg viewBox="0 0 24 24" className="tk" aria-hidden="true"><path d="M3 13l5.5 5.5L21 6" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </button>
              <small className="lp-note">{pending ? t("pendingNote") : counts[code] === undefined ? t("loading") : `${counts[code]!.toLocaleString("en-US")} ${t("words")}`}</small>
            </li>
          );
        })}
      </ul>
    </RoyalPage>
  );
}
