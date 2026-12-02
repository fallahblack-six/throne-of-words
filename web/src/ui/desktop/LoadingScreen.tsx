import { useEffect, useState, type CSSProperties } from "react";
import { useSettings } from "../../state/settings";
import { loadVocabulary } from "../../vocabulary/loader";
import { deskImg, loadImage } from "./assets";
import { Dust } from "./Dust";
import { BOOK_GLOW, LOAD_BAR, LOAD_TIP, LOAD_TITLE, pos, REF_H, REF_W } from "./layout";
import { runPreload, TIMING, type Resource } from "./preload";
import "./desktop.css";

const SPRITES = [
  "icon-crown", "icon-rook", "icon-diamond", "icon-cards", "icon-star", "icon-dice", "icon-trophy", "icon-puzzle",
  "icon-swords", "icon-flags", "icon-gamepad", "icon-book",
  "top-language", "top-settings", "top-stats", "top-achievements", "top-exit",
];

/** Everything the menu needs before it is shown. Weights only decide how much each item moves the bar. */
export function desktopResources(lang: Parameters<typeof loadVocabulary>[0]): Resource[] {
  return [
    { id: "menu-bg", weight: 40, load: () => loadImage(deskImg("menu-bg")) },
    ...SPRITES.map((n) => ({ id: n, weight: 2, load: () => loadImage(deskImg(n)) })),
    { id: `vocabulary-${lang}`, weight: 26, load: () => loadVocabulary(lang) },
  ];
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function LoadingScreen({ onDone }: { onDone: () => void }) {
  const { t, settings } = useSettings();
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState<string[]>([]);
  const [artReady, setArtReady] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let alive = true;
    loadImage(deskImg("loading-bg")).then(() => alive && setArtReady(true), () => alive && setArtReady(true));
    const started = Date.now();
    (async () => {
      const { failed: bad } = await runPreload(desktopResources(settings.language), (p) => alive && setProgress(p));
      if (!alive) return;
      setFailed(bad);
      setProgress(1);
      await sleep(Math.max(0, TIMING.minShowMs - (Date.now() - started)) + TIMING.holdMs + (bad.length ? TIMING.failedHoldMs : 0));
      if (!alive) return;
      setLeaving(true);
      await sleep(TIMING.fadeMs);
      if (alive) onDone();
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pct = Math.round(progress * 100);
  const c = (cx: number, cy: number, w: number, h: number): CSSProperties => ({
    left: `${((cx - w / 2) / REF_W) * 100}%`, top: `${((cy - h / 2) / REF_H) * 100}%`,
    width: `${(w / REF_W) * 100}%`, height: `${(h / REF_H) * 100}%`,
  });

  return (
    <div className={`dk dk-loading${artReady ? " ready" : ""}${leaving ? " leaving" : ""}`} style={{ "--bg": `url(${deskImg("loading-bg")})` } as CSSProperties} data-testid="loading-screen">
      <div className="stage" role="status" aria-live="polite" aria-label={t("loadingTitle")}>
        <h1 className="sr-only">Throne of Words</h1>
        <div className="glow" style={pos(BOOK_GLOW)} aria-hidden="true" />
        <Dust count={22} />

        <div className="l-title" style={c(LOAD_TITLE.cx, LOAD_TITLE.cy, 420, 90)}>{t("loadingTitle")}</div>

        <div className="lbar" style={pos(LOAD_BAR)} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={t("loadingTitle")}>
          <div className="lbar-frame" />
          <div className="lbar-track">
            <div className="lbar-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="lbar-medal"><span>{pct}%</span></div>
        </div>

        <div className="l-tip" style={c(LOAD_TIP.cx, LOAD_TIP.cy, 760, 56)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21h6v-1H9v1zm3-19a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2z" /></svg>
          <span>{t("loadingTip")}</span>
        </div>
        {failed.length > 0 && <div className="l-fail" role="alert">{t("loadFailed")}</div>}
      </div>
    </div>
  );
}
