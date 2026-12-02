import { useSettings } from "../../state/settings";
import type { ScreenId } from "../screens";
import { LanguageList } from "./LanguageList";

export function Settings({ go }: { go: (s: ScreenId) => void }) {
  const { settings, update, t } = useSettings();
  return (
    <section className="panel" aria-label={t("settings")}>
      <h2>{t("settings")}</h2>

      <h3>{t("language")}</h3>
      <LanguageList />

      <h3>{t("music")}</h3>
      <button className="btn toggle" role="switch" aria-checked={settings.music} aria-label={t("music")} onClick={() => update({ music: !settings.music })}>
        {settings.music ? t("on") : t("off")}
      </button>

      <h3>{t("sound")}</h3>
      <button className="btn toggle" role="switch" aria-checked={settings.sound} aria-label={t("sound")} onClick={() => update({ sound: !settings.sound })}>
        {settings.sound ? t("on") : t("off")}
      </button>

      <p><button className="btn" onClick={() => go("menu")}>{t("back")}</button></p>
    </section>
  );
}
