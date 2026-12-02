import { useSettings } from "../../state/settings";
import { PLACEHOLDER_SCREENS, type ScreenId } from "../screens";

export function Placeholder({ id, go }: { id: Exclude<ScreenId, "menu" | "settings" | "language">; go: (s: ScreenId) => void }) {
  const { t } = useSettings();
  const info = PLACEHOLDER_SCREENS[id];
  return (
    <section className="panel" aria-label={t(info.title)}>
      <h2>{t(info.title)}</h2>
      <p>{t("notBuilt")}</p>
      <p className="muted">{t("needsSpec")}</p>
      {info.phase !== null && <p className="muted">{t("plannedIn")}: {t("phase")} {info.phase}</p>}
      <button className="btn" onClick={() => go("menu")}>{t("back")}</button>
    </section>
  );
}
