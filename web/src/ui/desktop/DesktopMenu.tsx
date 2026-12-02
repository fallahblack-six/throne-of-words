import type { CSSProperties } from "react";
import type { StringKey } from "../../i18n/strings";
import { useSettings } from "../../state/settings";
import { LANGUAGES } from "../../vocabulary/languages";
import type { ScreenId } from "../screens";
import { deskImg } from "./assets";
import { Dust } from "./Dust";
import { HOW, JOIN, MORE, ONLINE, PLAY, pos, ROOM_RECTS, TOP_CENTERS, topRect } from "./layout";
import "./desktop.css";

interface Room { id: ScreenId; icon: string; label: StringKey; sub?: StringKey }

/** The 8 approved rooms, in the reference order (Game Room 1..8). Rules of each room are NOT built yet. */
export const ROOMS: Room[] = [
  { id: "online", icon: "crown", label: "onlineRace" },
  { id: "offline", icon: "rook", label: "offlineMode", sub: "playVsBot" },
  { id: "daily", icon: "diamond", label: "dailyChallenge" },
  { id: "minigame", icon: "cards", label: "dailyMiniGame" },
  { id: "wheel", icon: "star", label: "wheelHouse" },
  { id: "rewards", icon: "dice", label: "rewards" },
  { id: "locked", icon: "trophy", label: "lockedWords" },
  { id: "vip", icon: "puzzle", label: "vip" },
];

const TOP: { id: ScreenId; icon: string; label: StringKey }[] = [
  { id: "settings", icon: "language", label: "language" },
  { id: "settings", icon: "settings", label: "settings" },
  { id: "stats", icon: "stats", label: "statistics" },
  { id: "achievements", icon: "achievements", label: "achievements" },
  { id: "exit", icon: "exit", label: "exit" },
];

const at = (rect: Parameters<typeof pos>[0], i: number): CSSProperties => ({ ...pos(rect), "--i": i }) as CSSProperties;

export function DesktopMenu({ go }: { go: (s: ScreenId) => void }) {
  const { t, settings } = useSettings();
  const dir = LANGUAGES[settings.language].dir;

  return (
    <div className="dk" style={{ "--bg": `url(${deskImg("menu-bg")})` } as CSSProperties}>
      <div className="stage" role="region" aria-label={t("mainMenu")} data-testid="desktop-menu">
        <h1 className="sr-only">Throne of Words</h1>
        <Dust count={14} />

        <nav aria-label="Top menu">
          {TOP.map((b, i) => (
            <button key={b.icon} className="tbtn" style={at(topRect(TOP_CENTERS[i]), i)} onClick={() => go(b.id)} aria-label={t(b.label)}>
              <span className="tring"><img src={deskImg(`top-${b.icon}`)} alt="" draggable={false} /></span>
              <span className="tlabel">{t(b.label)}</span>
            </button>
          ))}
        </nav>

        <button className="rbtn v-purple r-play" style={at(PLAY, 3)} onClick={() => go("playgame")}>
          <span className="face">
            <img className="ico" src={deskImg("icon-swords")} alt="" draggable={false} />
            <span className="lbl" dir={dir}>{t("playGame")}</span>
          </span>
        </button>

        {ROOMS.map((r, i) => (
          <button key={r.id} className="rbtn v-navy r-room" style={at(ROOM_RECTS[i], 4 + i)} onClick={() => go(r.id)}>
            <span className="face">
              <img className="ico" src={deskImg(`icon-${r.icon}`)} alt="" draggable={false} />
              <span className="lbl" dir={dir}>
                {t(r.label)}
                {r.sub && <small>{t(r.sub)}</small>}
              </span>
            </span>
          </button>
        ))}

        <button className="rbtn v-blue r-big" style={at(ONLINE, 12)} onClick={() => go("online")}>
          <span className="face">
            <img className="ico" src={deskImg("icon-flags")} alt="" draggable={false} />
            <span className="lbl" dir={dir}>{t("onlineRace")}</span>
          </span>
        </button>
        <button className="rbtn v-green r-big" style={at(MORE, 13)} onClick={() => go("moregames")}>
          <span className="face">
            <img className="ico" src={deskImg("icon-gamepad")} alt="" draggable={false} />
            <span className="lbl" dir={dir}>{t("moreGames")}</span>
          </span>
        </button>
        <button className="rbtn v-purple r-big" style={at(HOW, 14)} onClick={() => go("howto")}>
          <span className="face">
            <img className="ico" src={deskImg("icon-book")} alt="" draggable={false} />
            <span className="lbl" dir={dir}>{t("howToPlay")}</span>
          </span>
        </button>

        <button className="join" style={at(JOIN, 15)} onClick={() => go("playgame")}>
          <span className="join-text" dir={dir}>
            <b>{t("joinAdventure")}</b>
            <span>{t("playWinEnjoy")}</span>
          </span>
          <span className="join-arrow" aria-hidden="true">&#10148;</span>
        </button>
      </div>
    </div>
  );
}
