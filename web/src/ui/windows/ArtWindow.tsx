import type { CSSProperties, ReactNode } from "react";
import { useSettings } from "../../state/settings";
import { LANGUAGES } from "../../vocabulary/languages";
import type { ScreenId } from "../screens";
import { deskImg } from "../desktop/assets";
import { pos, REF_W, type Rect as SoundRect } from "../desktop/layout";
import "../desktop/desktop.css";
import "./windows.css";

/** Geometry of the window references (1536 x 1024). Each reference keeps its aspect ratio: it is never cropped to the screen or stretched. */
export const W = 1536;
export const H = 1024;
export interface Rect { x0: number; y0: number; x1: number; y1: number }
export const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

/** Position (in % of the reference stage) of a rectangle given in reference pixels. */
export const box = (b: Rect): CSSProperties => ({
  left: `${(b.x0 / W) * 100}%`, top: `${(b.y0 / H) * 100}%`, width: `${((b.x1 - b.x0) / W) * 100}%`, height: `${((b.y1 - b.y0) / H) * 100}%`,
});
/** Font size given in reference pixels, as a share of the reference stage width (the stage is a size container). */
export const fs = (px: number): CSSProperties => ({ fontSize: `${(px / W) * 100}cqw` });
/** Shrinks a font size when the (translated) text is longer than the English reference text. */
export const fit = (px: number, text: string, ideal: number): number => Math.round(px * Math.min(1, ideal / Math.max(1, [...text].length)));

export const winArt = (name: string): string => new URL(`${import.meta.env.BASE_URL}assets/windows/${name}.webp`, document.baseURI).href;

/* ---- the Sound window is the model: its frame, ribbon, borders and scene are kept exactly; only the inside of the frame changes ---- */
export const CLOSE: SoundRect = { x0: 1262, y0: 150, x1: 1354, y1: 242 };       // same Close hotspot as Sound
const CONTENT: SoundRect = { x0: 430, y0: 236, x1: 1243, y1: 718 };             // inside of the Sound frame (where its 4 rows are)
const BACK: SoundRect = { x0: 490, y0: 735, x1: 800, y1: 832 };                 // Sound's left bottom plate (Reset)
const HOME: SoundRect = { x0: 885, y0: 735, x1: 1185, y1: 832 };                // Sound's right bottom plate (Save)

/** Where the inside of each reference sits (reference pixels): the panel interior, without its own frame, ribbon or scene. */
export const CROPS = {
  language: { art: "language-bg", crop: r(250, 250, 1286, 770) },
  login: { art: "login-bg", crop: r(345, 238, 1208, 884) },
  about: { art: "about-bg", crop: r(190, 248, 1356, 822) },
  share: { art: "share-bg", crop: r(190, 248, 1358, 832) },
} as const;

const cq = (v: number) => `${(v / REF_W) * 100}cqw`;

/** The reference interior, scaled to fit inside the Sound frame (never stretched or cut), with soft edges that melt into the frame. */
function Inner({ art, crop, children }: { art: string; crop: Rect; children: ReactNode }) {
  const cw = crop.x1 - crop.x0, ch = crop.y1 - crop.y0;
  const aw = CONTENT.x1 - CONTENT.x0, ah = CONTENT.y1 - CONTENT.y0;
  const s = Math.min(aw / cw, ah / ch);
  const wx = CONTENT.x0 + (aw - cw * s) / 2, wy = CONTENT.y0 + (ah - ch * s) / 2;
  return (
    <div className="aw-inner" style={pos({ x0: wx, y0: wy, x1: wx + cw * s, y1: wy + ch * s })}>
      <div className="aw-stage" style={{ left: cq(-crop.x0 * s), top: cq(-crop.y0 * s), width: cq(W * s), height: cq(H * s) }}>
        <img className="aw-art" src={art} alt="" draggable={false} />
        {children}
      </div>
    </div>
  );
}

const Arrow = () => (
  <svg viewBox="0 0 48 32" className="aw-ico" aria-hidden="true"><path d="M20 2L3 16l17 14v-9h25V11H20z" fill="#ffd23a" stroke="#8a4b05" strokeWidth="2" strokeLinejoin="round" /></svg>
);
const House = () => (
  <svg viewBox="0 0 48 40" className="aw-ico" aria-hidden="true"><path d="M24 3L3 21h6v16h12V25h6v12h12V21h6z" fill="#ffd23a" stroke="#8a4b05" strokeWidth="2" strokeLinejoin="round" /></svg>
);

/**
 * Settings window built on the Sound frame. Back (left plate) returns to Settings, Home (right plate) to the main menu, X to Settings (like Sound).
 * With `art`/`crop` the reference interior fills the frame and the children are positioned in reference pixels; without them the children fill the frame (Game Guide).
 */
export function FrameWindow({ title, testId, go, win, children }: { title: string; testId: string; go: (s: ScreenId) => void; win?: keyof typeof CROPS; children?: ReactNode }) {
  const { t, settings } = useSettings();
  const dir = LANGUAGES[settings.language].dir;
  const bg = deskImg("settings-frame");
  const w = win ? CROPS[win] : null;
  return (
    <div className="dk" style={{ "--bg": `url(${bg})`, "--edge-l": `url(${deskImg("menu-edge-left")})`, "--edge-r": `url(${deskImg("menu-edge-right")})`, "--edge-t": `url(${deskImg("menu-edge-top")})`, "--edge-b": `url(${deskImg("menu-edge-bottom")})` } as CSSProperties}>
      <div className="stage" role="region" aria-label={title} data-testid={testId} dir={dir}>
        <div className="vext vext-t" aria-hidden="true" />
        <div className="vext vext-b" aria-hidden="true" />
        <h1 className="sr-only">{title}</h1>
        <button type="button" className="hot hot-top" style={pos(CLOSE)} onClick={() => go("settings")} aria-label={t("close")} />
        {w ? <Inner art={winArt(w.art)} crop={w.crop}>{children}</Inner> : <div className="aw-area" style={pos(CONTENT)}>{children}</div>}
        <button type="button" className="hot hot-join aw-plate" style={pos(BACK)} onClick={() => go("settings")} aria-label={t("back")} data-testid="aw-back"><Arrow /><span className="aw-gold">{t("back")}</span></button>
        <button type="button" className="hot hot-join aw-plate" style={pos(HOME)} onClick={() => go("menu")} aria-label={t("home")} data-testid="aw-home"><House /><span className="aw-gold">{t("home")}</span></button>
      </div>
    </div>
  );
}
