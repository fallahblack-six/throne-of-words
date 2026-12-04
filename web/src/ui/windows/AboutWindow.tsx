import { useSettings } from "../../state/settings";
import type { ScreenId } from "../screens";
import { ArtWindow, SPECS, box, fs, r } from "./ArtWindow";

/** About window (approved reference). Only confirmed facts: creator F.BLACK and Pair of Six Games Studio. No sample contact details, no version number. */
export function AboutWindow({ go }: { go: (s: ScreenId) => void }) {
  const { t } = useSettings();
  return (
    <ArtWindow spec={SPECS.about} title={t("aboutTitle")} testId="about-window" go={go}>
      <p className="aw-txt aw-white" style={{ ...box(r(775, 345, 1335, 470)), ...fs(34), fontWeight: 600 }}>{t("aboutTagline")}</p>
      <div className="aw-txt" style={{ ...box(r(1010, 530, 1295, 655)), flexDirection: "column", gap: "0.3cqw" }}>
        <span className="aw-gold" style={fs(38)}>{t("aboutDevelopedBy")}</span>
        <b className="aw-white" style={{ ...fs(70), lineHeight: 1 }}>F.BLACK</b>
      </div>
      <p className="aw-pill aw-white" style={{ ...box(r(440, 688, 1100, 764)), ...fs(40) }}>Pair of Six Games Studio</p>
    </ArtWindow>
  );
}
