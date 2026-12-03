import { useSettings } from "../../state/settings";
import { LANGUAGES } from "../../vocabulary/languages";
import type { ScreenId } from "../screens";
import { RoyalPage } from "./RoyalPage";

export function About({ go }: { go: (s: ScreenId) => void }) {
  const { t } = useSettings();
  return (
    <RoyalPage title={t("aboutTitle")} onBack={() => go("settings")} testId="about-page">
      <p className="rp-name">Throne of Words</p>
      <p className="rp-lead">{t("aboutDesc")}</p>
      <dl className="rp-facts">
        <div><dt>{t("aboutCreator")}</dt><dd>F.BLACK</dd></div>
        <div><dt>{t("aboutStudio")}</dt><dd>Pair of Six Games Studio</dd></div>
        <div><dt>{t("aboutPlatform")}</dt><dd>{t("aboutPlatformValue")}</dd></div>
        <div>
          <dt>{t("aboutLanguages")}</dt>
          <dd>
            <ul className="rp-chips">
              {Object.values(LANGUAGES).map((l) => (
                <li key={l.code} className={l.status === "available" ? "on" : ""} dir={l.dir}>
                  {l.name} <small>{l.status === "available" ? t("aboutLangAvailable") : t("aboutLangPending")}</small>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
    </RoyalPage>
  );
}
