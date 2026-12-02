import type { CSSProperties } from "react";
import type { StringKey } from "../../i18n/strings";
import { useSettings } from "../../state/settings";
import { LANGUAGES } from "../../vocabulary/languages";
import { deskImg } from "../desktop/assets";
import { JOIN, REF_H, REF_W, ROOM_RECTS, TOP_CENTERS, topRect, type Rect } from "../desktop/layout";
import { ROOMS, type ScreenId } from "../screens";

const TOP: { id: ScreenId; label: StringKey }[] = [
  { id: "language", label: "language" },
  { id: "settings", label: "settings" },
  { id: "stats", label: "statistics" },
  { id: "achievements", label: "achievements" },
  { id: "exit", label: "exit" },
];

/** Areas of the approved menu art that are shown on phones (reference pixels). */
const TOP_AREA: Rect = { x0: 1140, y0: 12, x1: 1640, y1: 110 };
const ROOMS_AREA: Rect = { x0: 465, y0: 330, x1: 1205, y1: 790 };
const JOIN_AREA: Rect = JOIN;

/** A window onto the approved art: the real image, cropped to `a`, scaled to the container width. */
function slice(a: Rect): CSSProperties {
  const w = a.x1 - a.x0, h = a.y1 - a.y0;
  return {
    aspectRatio: `${w} / ${h}`,
    backgroundImage: `var(--art)`,
    backgroundSize: `${(REF_W / w) * 100}% auto`,
    backgroundPosition: `${(a.x0 / (REF_W - w)) * 100}% ${(a.y0 / (REF_H - h)) * 100}%`,
  };
}
/** A rectangle given in reference pixels, as percentages of the area it sits in. */
function rel(r: Rect, a: Rect): CSSProperties {
  const w = a.x1 - a.x0, h = a.y1 - a.y0;
  return { left: `${((r.x0 - a.x0) / w) * 100}%`, top: `${((r.y0 - a.y0) / h) * 100}%`, width: `${((r.x1 - r.x0) / w) * 100}%`, height: `${((r.y1 - r.y0) / h) * 100}%` };
}

export function MainMenu({ go }: { go: (s: ScreenId) => void }) {
  const { t, settings } = useSettings();
  const dir = LANGUAGES[settings.language].dir;
  const vars = { "--art": `url(${deskImg("menu-bg")})`, "--hero": `url(${deskImg("menu-hero")})` } as CSSProperties;

  return (
    <div className="mm" style={vars}>
      <section className="mm-inner" aria-label={t("mainMenu")} data-testid="mobile-menu">
        <h1 className="sr-only">Throne of Words</h1>

        <nav className="mm-top m-slice" style={slice(TOP_AREA)} aria-label="Top menu">
          {TOP.map((b, i) => (
            <button key={b.label} className="hot hot-top" style={rel(topRect(TOP_CENTERS[i]), TOP_AREA)} onClick={() => go(b.id)} aria-label={t(b.label)} />
          ))}
        </nav>

        <div className="mm-hero" aria-hidden="true" />

        <div className="m-slice mm-rooms" style={slice(ROOMS_AREA)}>
          {ROOMS.map((r, i) => {
            const sub = "sub" in r ? ` ${t(r.sub)}` : "";
            return (
              <button key={r.id} className="hot hot-room" data-room={r.id} style={rel(ROOM_RECTS[i], ROOMS_AREA)} onClick={() => go(r.id)} aria-label={t(r.label) + sub} />
            );
          })}
        </div>

        <div className="m-slice mm-join" style={slice(JOIN_AREA)}>
          <button className="hot hot-join" style={{ inset: 0 }} onClick={() => go("offline")} aria-label={t("joinAdventure")} />
        </div>

        <button className="mm-how" onClick={() => go("howto")} dir={dir}>{t("howToPlay")}</button>
        <p className="mm-slogan" dir={dir}>{t("slogan")}</p>
      </section>
    </div>
  );
}
