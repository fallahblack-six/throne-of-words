import type { StringKey } from "../../i18n/strings";
import { useSettings } from "../../state/settings";
import { img } from "../assets";
import type { ScreenId } from "../screens";

const ITEMS: { id: ScreenId; icon: string; label: StringKey }[] = [
  { id: "menu", icon: "home", label: "home" },
  { id: "shop", icon: "shop", label: "shop" },
  { id: "friends", icon: "friend", label: "friends" },
  { id: "settings", icon: "opt", label: "settings" },
];

export function BottomNav({ current, go }: { current: ScreenId; go: (s: ScreenId) => void }) {
  const { t } = useSettings();
  return (
    <nav className="bottomnav" aria-label="Main navigation">
      {ITEMS.map((i) => (
        <button key={i.id} className={current === i.id ? "active" : ""} onClick={() => go(i.id)} aria-current={current === i.id ? "page" : undefined}>
          <img src={img(i.icon)} alt="" />
          <span>{t(i.label)}</span>
        </button>
      ))}
    </nav>
  );
}
