import type { StringKey } from "../../i18n/strings";
import { useSettings } from "../../state/settings";
import { img } from "../assets";
import { ROOMS, type ScreenId } from "../screens";

const SHORTCUTS: { id: ScreenId; label: StringKey }[] = [
  { id: "settings", label: "language" },
  { id: "settings", label: "settings" },
  { id: "stats", label: "statistics" },
  { id: "achievements", label: "achievements" },
];

export function MainMenu({ go }: { go: (s: ScreenId) => void }) {
  const { t } = useSettings();
  return (
    <section className="menu" aria-label="Main menu">
      <div className="shortcuts">
        {SHORTCUTS.map((x) => (
          <button key={x.label} className="chip" onClick={() => go(x.id)}>{t(x.label)}</button>
        ))}
      </div>
      <img className="logo" src={img("logo")} alt="Throne of Words" />
      <div className="rooms">
        {ROOMS.map((r) => (
          <button key={r.id} className="room" data-room={r.id} onClick={() => go(r.id)}>
            <span>{t(r.label)}</span>
            {"sub" in r && <small>{t(r.sub)}</small>}
          </button>
        ))}
      </div>
      <div className="menu-bottom">
        <button className="btn" onClick={() => go("offline")}>{t("joinAdventure")}</button>
        <button className="chip" onClick={() => go("howto")}>{t("howToPlay")}</button>
        <p className="slogan-m">{t("slogan")}</p>
      </div>
    </section>
  );
}
