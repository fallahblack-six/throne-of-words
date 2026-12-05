import { useSettings } from "../../state/settings";
import type { StringKey } from "../../i18n/strings";
import { PLACEHOLDER_SCREENS, ROOMS, type ScreenId } from "../screens";
import { FrameWindow } from "./ArtWindow";

const SECTIONS: { h: StringKey; p: StringKey }[] = [
  { h: "guideGoalH", p: "guideGoal" },
  { h: "guideTurnH", p: "guideTurn" },
  { h: "guideLangH", p: "guideLang" },
];

/** Game Guide on the Sound frame. Same texts as the phone Guide, all from the localization system (follows the game language). */
export function GuideWindow({ go }: { go: (s: ScreenId) => void }) {
  const { t } = useSettings();
  return (
    <FrameWindow title={t("guideTitle")} testId="guide-page" go={go}>
      <div className="gw">
        {SECTIONS.map((s) => <article key={s.h} className="gw-card"><h2>{t(s.h)}</h2><p>{t(s.p)}</p></article>)}
        <article className="gw-card">
          <h2>{t("guideRoomsH")}</h2>
          <p>{t("guideRoomsNote")}</p>
          <ul className="gw-rooms">
            {ROOMS.map((room) => (
              <li key={room.id}><span>{t(room.label)}</span>{room.id in PLACEHOLDER_SCREENS && <small>{t("guideSoon")}</small>}</li>
            ))}
          </ul>
        </article>
        <article className="gw-card"><h2>{t("guideMoreH")}</h2><p>{t("guideMore")}</p></article>
        <article className="gw-card"><h2>{t("guideSettingsH")}</h2><p>{t("guideSettings")}</p></article>
      </div>
    </FrameWindow>
  );
}
