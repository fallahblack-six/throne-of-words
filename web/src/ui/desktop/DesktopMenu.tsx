import type { CSSProperties } from "react";
import type { StringKey } from "../../i18n/strings";
import { useSettings } from "../../state/settings";
import { LANGUAGES } from "../../vocabulary/languages";
import { ROOMS, type ScreenId } from "../screens";
import { deskImg } from "./assets";
import { Dust } from "./Dust";
import { HOW, JOIN, pos, ROOM_RECTS, SLOGAN, TOP_CENTERS, topRect } from "./layout";
import "./desktop.css";

const TOP: { id: ScreenId; label: StringKey }[] = [
  { id: "language", label: "language" },
  { id: "settings", label: "settings" },
  { id: "stats", label: "statistics" },
  { id: "achievements", label: "achievements" },
  { id: "exit", label: "exit" },
];

const at = (rect: Parameters<typeof pos>[0], i: number): CSSProperties => ({ ...pos(rect), "--i": i }) as CSSProperties;

/**
 * The approved art (castle, king, queen, logo, gold buttons) is the background. Real, accessible buttons sit exactly
 * on top of it, so every room, shortcut and the Join button is clickable and keyboard-reachable.
 */
export function DesktopMenu({ go }: { go: (s: ScreenId) => void }) {
  const { t, settings } = useSettings();
  const dir = LANGUAGES[settings.language].dir;

  return (
    <div className="dk" style={{ "--bg": `url(${deskImg("menu-bg")})`, "--edge-l": `url(${deskImg("menu-edge-left")})`, "--edge-r": `url(${deskImg("menu-edge-right")})`, "--edge-t": `url(${deskImg("menu-edge-top")})`, "--edge-b": `url(${deskImg("menu-edge-bottom")})` } as CSSProperties}>
      <div className="stage" role="region" aria-label={t("mainMenu")} data-testid="desktop-menu">
        <div className="vext vext-t" aria-hidden="true" />
        <div className="vext vext-b" aria-hidden="true" />
        <h1 className="sr-only">Throne of Words</h1>
        <Dust count={14} />

        <nav aria-label="Top menu">
          {TOP.map((b, i) => (
            <button key={b.label} className="hot hot-top" style={at(topRect(TOP_CENTERS[i]), i)} onClick={() => go(b.id)} aria-label={t(b.label)} />
          ))}
        </nav>

        {ROOMS.map((r, i) => {
          const sub = "sub" in r ? ` ${t(r.sub)}` : "";
          return (
            <button key={r.id} className="hot hot-room" data-room={r.id} style={at(ROOM_RECTS[i], 4 + i)} onClick={() => go(r.id)} aria-label={t(r.label) + sub} />
          );
        })}

        <button className="hot hot-join" style={at(JOIN, 15)} onClick={() => go("offline")} aria-label={t("joinAdventure")} />
        <button className="pill-how" style={at(HOW, 16)} onClick={() => go("howto")} dir={dir}>{t("howToPlay")}</button>
        <p className="slogan" style={at(SLOGAN, 17)} dir={dir}>{t("slogan")}</p>
      </div>
    </div>
  );
}
