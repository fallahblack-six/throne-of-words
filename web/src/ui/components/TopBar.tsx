import { PLAYER_PLACEHOLDER } from "../../state/player";
import { useSettings } from "../../state/settings";
import { img } from "../assets";
import type { ScreenId } from "../screens";

export function TopBar({ go }: { go: (s: ScreenId) => void }) {
  const { t } = useSettings();
  return (
    <header className="topbar">
      <button className="avatar" aria-label={t("profile")} onClick={() => go("profile")}>
        <img src={img("av1")} alt="" />
      </button>
      <div className="pills">
        <span className="pill" title={t("coins")}><img src={img("coin")} alt={t("coins")} />{PLAYER_PLACEHOLDER.coins}</span>
        <span className="pill" title={t("gems")}><img src={img("gem")} alt={t("gems")} />{PLAYER_PLACEHOLDER.gems}</span>
        <span className="pill" title={t("trophies")}><img src={img("cupi")} alt={t("trophies")} />{PLAYER_PLACEHOLDER.trophies}</span>
      </div>
    </header>
  );
}
