import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useSettings } from "../../state/settings";
import { LANGUAGES } from "../../vocabulary/languages";
import type { ScreenId } from "../screens";
import "./windows.css";

/** Geometry of the approved window references (1536 x 1024). The art keeps this aspect ratio, never cropped or stretched. */
export const W = 1536;
export const H = 1024;
export interface Rect { x0: number; y0: number; x1: number; y1: number }
export const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

export const box = (b: Rect): CSSProperties => ({
  left: `${(b.x0 / W) * 100}%`, top: `${(b.y0 / H) * 100}%`, width: `${((b.x1 - b.x0) / W) * 100}%`, height: `${((b.y1 - b.y0) / H) * 100}%`,
});
/** Font size given in reference pixels, as a share of the stage width (the stage is a size container). */
export const fs = (px: number): CSSProperties => ({ fontSize: `${(px / W) * 100}cqw` });

/** Shrinks a font size when the (translated) text is longer than the English reference text. */
export const fit = (px: number, text: string, ideal: number): number => Math.round(px * Math.min(1, ideal / Math.max(1, [...text].length)));

export const winArt = (name: string): string => new URL(`${import.meta.env.BASE_URL}assets/windows/${name}.webp`, document.baseURI).href;

/** Landscape screens show the art window; portrait phones keep the compact panel layout. */
export const STAGE_QUERY = "(min-width: 560px) and (min-aspect-ratio: 11/10)";
export function useStage(): boolean {
  const read = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(STAGE_QUERY).matches;
  const [on, setOn] = useState(read);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(STAGE_QUERY);
    const f = () => setOn(mq.matches);
    f();
    mq.addEventListener?.("change", f);
    return () => mq.removeEventListener?.("change", f);
  }, []);
  return on;
}

export interface WindowSpec { art: string; title: Rect; close: Rect; back: Rect; backLabel: Rect }
export const SPECS = {
  language: { art: "language-bg", title: r(560, 112, 985, 205), close: r(1195, 92, 1330, 225), back: r(500, 785, 1035, 925), backLabel: r(748, 812, 925, 895) },
  login: { art: "login-bg", title: r(600, 100, 950, 212), close: r(1105, 98, 1228, 208), back: r(560, 880, 980, 985), backLabel: r(748, 896, 905, 962) },
  about: { art: "about-bg", title: r(625, 110, 915, 205), close: r(1240, 95, 1375, 230), back: r(535, 830, 1000, 960), backLabel: r(748, 858, 925, 925) },
  share: { art: "share-bg", title: r(615, 108, 930, 208), close: r(1235, 90, 1385, 238), back: r(555, 845, 980, 975), backLabel: r(748, 873, 915, 948) },
} satisfies Record<string, WindowSpec>;

/**
 * Royal window: the approved reference art with real HTML on top (title, Back, Close and the controls of each window).
 * Back returns to Settings; Close leaves Settings for the main menu.
 */
export function ArtWindow({ spec, title, testId, go, children }: { spec: WindowSpec; title: string; testId: string; go: (s: ScreenId) => void; children?: ReactNode }) {
  const { t, settings } = useSettings();
  const dir = LANGUAGES[settings.language].dir;
  const art = winArt(spec.art);
  return (
    <div className="aw" style={{ "--bg": `url(${art})` } as CSSProperties} dir={dir}>
      <div className="aw-stage" role="region" aria-label={title} data-testid={testId}>
        <img className="aw-art" src={art} alt="" draggable={false} />
        <h1 className="aw-txt" style={box(spec.title)}><span className="aw-gold" style={fs(fit(76, title, 9))}>{title}</span></h1>
        <button type="button" className="aw-hit" style={box(spec.close)} onClick={() => go("menu")} aria-label={t("close")} />
        {children}
        <button type="button" className="aw-hit" style={box(spec.back)} onClick={() => go("settings")} aria-label={t("back")} data-testid="aw-back" />
        <span className="aw-txt" style={box(spec.backLabel)} aria-hidden="true"><span className="aw-gold" style={fs(fit(62, t("back"), 6))}>{t("back")}</span></span>
      </div>
    </div>
  );
}
