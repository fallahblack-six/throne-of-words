import type { StringKey } from "../../i18n/strings";
import { useSettings } from "../../state/settings";
import { img } from "../assets";
import type { ScreenId } from "../screens";

const TILES: { id: ScreenId; art: string; label: StringKey; cls: string }[] = [
  { id: "online", art: "tOnline", label: "onlineRace", cls: "tile-online" },
  { id: "offline", art: "tOffline", label: "offlineMode", cls: "tile-offline" },
  { id: "daily", art: "tDaily", label: "dailyChallenge", cls: "tile-daily" },
];

const SECONDARY: { id: ScreenId; label: StringKey; icon?: string }[] = [
  { id: "minigame", label: "dailyMiniGame" },
  { id: "wheel", label: "wheelHouse" },
  { id: "rewards", label: "rewards" },
  { id: "locked", label: "lockedWords" },
  { id: "vip", label: "vip", icon: "vipG" },
];

export function MainMenu({ go }: { go: (s: ScreenId) => void }) {
  const { t } = useSettings();
  return (
    <section className="menu" aria-label="Main menu">
      <img className="logo" src={img("logo")} alt="Throne of Words" />
      <div className="tiles">
        {TILES.map((x) => (
          <button key={x.id} className={`tile ${x.cls}`} onClick={() => go(x.id)}>
            <img src={img(x.art)} alt="" />
            <span className="tile-label">{t(x.label)}</span>
          </button>
        ))}
      </div>
      <div className="secondary">
        {SECONDARY.map((x) => (
          <button key={x.id} className="chip" onClick={() => go(x.id)}>
            {x.icon && <img src={img(x.icon)} alt="" />}
            {t(x.label)}
          </button>
        ))}
      </div>
    </section>
  );
}
