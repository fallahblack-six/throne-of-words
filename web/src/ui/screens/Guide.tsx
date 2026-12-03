import type { StringKey } from "../../i18n/strings";
import { useSettings } from "../../state/settings";
import { PLACEHOLDER_SCREENS, ROOMS, type ScreenId } from "../screens";
import { RoyalPage } from "./RoyalPage";

const SECTIONS: { h: StringKey; p: StringKey }[] = [
  { h: "guideGoalH", p: "guideGoal" },
  { h: "guideTurnH", p: "guideTurn" },
  { h: "guideLangH", p: "guideLang" },
];

/** Rules that exist today. Nothing about scoring, rounds or the economy is invented: those sections say they are not released yet. */
export function Guide({ go }: { go: (s: ScreenId) => void }) {
  const { t } = useSettings();
  return (
    <RoyalPage title={t("guideTitle")} onBack={() => go("settings")} testId="guide-page">
      {SECTIONS.map((s) => (
        <article key={s.h} className="rp-sec"><h2>{t(s.h)}</h2><p>{t(s.p)}</p></article>
      ))}
      <article className="rp-sec">
        <h2>{t("guideRoomsH")}</h2>
        <p>{t("guideRoomsNote")}</p>
        <ul className="rp-rooms">
          {ROOMS.map((r) => (
            <li key={r.id}>
              <span>{t(r.label)}</span>
              {/* every room is still a placeholder page; this stays truthful by construction */}
              {r.id in PLACEHOLDER_SCREENS && <small>{t("guideSoon")}</small>}
            </li>
          ))}
        </ul>
      </article>
      <article className="rp-sec"><h2>{t("guideMoreH")}</h2><p>{t("guideMore")}</p></article>
      <article className="rp-sec"><h2>{t("guideSettingsH")}</h2><p>{t("guideSettings")}</p></article>
    </RoyalPage>
  );
}
