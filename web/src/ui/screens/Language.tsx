import { useSettings } from "../../state/settings";
import type { ScreenId } from "../screens";
import { LanguageList } from "./LanguageList";

/** Dedicated language picker (opened by the Language shortcut). Settings is a separate screen. */
export function Language({ go }: { go: (s: ScreenId) => void }) {
  const { t } = useSettings();
  return (
    <section className="panel" aria-label={t("language")}>
      <h2>{t("language")}</h2>
      <LanguageList />
      <p><button className="btn" onClick={() => go("settings")}>{t("back")}</button></p>
    </section>
  );
}
