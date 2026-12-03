import type { CSSProperties, ReactNode } from "react";
import { useSettings } from "../../state/settings";
import { LANGUAGES } from "../../vocabulary/languages";
import { deskImg } from "../desktop/assets";
import "./settings.css";
import "./pages.css";

/** Shared royal-style page (purple panel, gold frame, art behind it) for Login, About and Game Guide. Works on phone and PC. */
export function RoyalPage({ title, onBack, children, testId }: { title: string; onBack: () => void; children: ReactNode; testId: string }) {
  const { t, settings } = useSettings();
  const dir = LANGUAGES[settings.language].dir;
  return (
    <div className="sm rp" style={{ "--bg": `url(${deskImg("settings-hub-bg")})` } as CSSProperties} dir={dir}>
      <section className="sm-panel rp-panel" role="region" aria-label={title} data-testid={testId}>
        <header className="sm-head">
          <h1>{title}</h1>
          <button type="button" className="sm-close" onClick={onBack} aria-label={t("close")}>×</button>
        </header>
        <div className="rp-body">{children}</div>
        <button type="button" className="sm-btn rp-back" onClick={onBack}><b>{t("back")}</b></button>
      </section>
    </div>
  );
}
