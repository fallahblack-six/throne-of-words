import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { DEFAULT_SETTINGS, sanitizeSettings, type Settings as SettingsData, useSettings } from "../../state/settings";
import { LANGUAGES } from "../../vocabulary/languages";
import type { StringKey } from "../../i18n/strings";
import type { ScreenId } from "../screens";
import { deskImg } from "../desktop/assets";
import { pos, type Rect } from "../desktop/layout";
import "../desktop/desktop.css";
import "./settings.css";

/** Geometry of the approved reference (1672 x 941). Real controls sit exactly on the art's control areas. */
const R = {
  close: { x0: 1262, y0: 150, x1: 1354, y1: 242 },
  sound: { x0: 1045, y0: 250, x1: 1232, y1: 330 },
  effects: { x0: 870, y0: 374, x1: 1150, y1: 424 },
  effectsPct: { x0: 1156, y0: 378, x1: 1232, y1: 422 },
  music: { x0: 1045, y0: 516, x1: 1232, y1: 596 },
  musicV: { x0: 870, y0: 634, x1: 1150, y1: 684 },
  musicPct: { x0: 1156, y0: 638, x1: 1232, y1: 682 },
  reset: { x0: 488, y0: 736, x1: 802, y1: 828 },
  save: { x0: 884, y0: 736, x1: 1192, y1: 828 },
  toast: { x0: 560, y0: 703, x1: 1110, y1: 735 },
} satisfies Record<string, Rect>;

const at = (r: Rect, i = 0): CSSProperties => ({ ...pos(r), "--i": i }) as CSSProperties;

interface Row { key: "sound" | "effectsVolume" | "music" | "musicVolume"; label: StringKey; hint: StringKey; kind: "toggle" | "slider" }
const ROWS: Row[] = [
  { key: "sound", label: "gameSound", hint: "gameSoundHint", kind: "toggle" },
  { key: "effectsVolume", label: "effectsVolume", hint: "effectsVolumeHint", kind: "slider" },
  { key: "music", label: "music", hint: "musicHint", kind: "toggle" },
  { key: "musicVolume", label: "musicVolume", hint: "musicVolumeHint", kind: "slider" },
];

function Toggle({ on, label, onChange, style }: { on: boolean; label: string; onChange: (v: boolean) => void; style?: CSSProperties }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`st-toggle${on ? " is-on" : ""}`} style={style} onClick={() => onChange(!on)}>
      <span className="st-toggle-text">{on ? "ON" : "OFF"}</span>
      <span className="st-knob" />
    </button>
  );
}

function Slider({ value, label, onChange, style }: { value: number; label: string; onChange: (v: number) => void; style?: CSSProperties }) {
  return (
    <input
      type="range" min={0} max={100} step={1} value={value} aria-label={label}
      className="st-range" style={{ ...style, "--v": `${value}%` } as CSSProperties}
      onChange={(e) => onChange(Number(e.currentTarget.value))}
    />
  );
}

export function Settings({ go, desktop }: { go: (s: ScreenId) => void; desktop: boolean }) {
  const { settings, update, preview, t } = useSettings();
  const [draft, setDraft] = useState<SettingsData>(settings);
  const [justSaved, setJustSaved] = useState(false);
  const dir = LANGUAGES[settings.language].dir;

  // the draft is applied live to the audio system; leaving without Save restores the saved settings
  useEffect(() => { preview(draft); }, [draft, preview]);
  useEffect(() => () => preview(null), [preview]);
  useEffect(() => { if (!justSaved) return; const id = window.setTimeout(() => setJustSaved(false), 2200); return () => window.clearTimeout(id); }, [justSaved]);

  const set = (patch: Partial<SettingsData>) => { setJustSaved(false); setDraft((d) => sanitizeSettings({ ...d, ...patch })); };
  const save = () => { update(draft); setJustSaved(true); };
  const reset = () => {
    const d = { ...DEFAULT_SETTINGS, language: settings.language };
    setDraft(d); update(d); setJustSaved(true);
  };
  const close = () => go("settings"); // Sound Settings is opened from the Settings menu

  const label = (k: StringKey) => t(k);
  const bg = deskImg("settings-bg");

  const controls = (rects: Record<string, Rect> | null): ReactNode => ROWS.map((row, i) => {
    const value = draft[row.key];
    const style = rects ? at(rects[row.key], 3 + i) : undefined;
    return row.kind === "toggle"
      ? <Toggle key={row.key} on={value as boolean} label={label(row.label)} onChange={(v) => set({ [row.key]: v })} style={style} />
      : <Slider key={row.key} value={value as number} label={label(row.label)} onChange={(v) => set({ [row.key]: v })} style={style} />;
  });

  if (desktop) {
    const rects = { sound: R.sound, effectsVolume: R.effects, music: R.music, musicVolume: R.musicV };
    return (
      <div className="dk" style={{ "--bg": `url(${bg})`, "--edge-l": `url(${deskImg("menu-edge-left")})`, "--edge-r": `url(${deskImg("menu-edge-right")})`, "--edge-t": `url(${deskImg("menu-edge-top")})`, "--edge-b": `url(${deskImg("menu-edge-bottom")})` } as CSSProperties}>
        <div className="stage" role="region" aria-label={t("settings")} data-testid="settings-stage">
          <div className="vext vext-t" aria-hidden="true" />
          <div className="vext vext-b" aria-hidden="true" />
          <h1 className="sr-only">{t("settings")}</h1>
          <button type="button" className="hot hot-top" style={at(R.close)} onClick={close} aria-label={t("close")} />
          {controls(rects)}
          <output className="st-pct" style={at(R.effectsPct)} aria-hidden="true">{draft.effectsVolume}%</output>
          <output className="st-pct" style={at(R.musicPct)} aria-hidden="true">{draft.musicVolume}%</output>
          <button type="button" className="hot hot-join" style={at(R.reset)} onClick={reset} aria-label={`${t("reset")} - ${t("resetHint")}`} />
          <button type="button" className="hot hot-join" style={at(R.save)} onClick={save} aria-label={`${t("save")} - ${t("saveHint")}`} />
          <p className="st-toast" style={at(R.toast)} role="status" dir={dir}>{justSaved ? t("saved") : ""}</p>
        </div>
      </div>
    );
  }

  // phone / narrow screens: the same royal look built entirely in CSS, big touch targets
  return (
    <div className="sm" style={{ "--bg": `url(${bg})` } as CSSProperties} dir={dir}>
      <section className="sm-panel" role="region" aria-label={t("settings")} data-testid="settings-phone">
        <header className="sm-head">
          <h1>{t("settings")}</h1>
          <button type="button" className="sm-close" onClick={close} aria-label={t("close")}>×</button>
        </header>
        <ul className="sm-rows">
          {ROWS.map((row) => {
            const value = draft[row.key];
            return (
              <li key={row.key} className="sm-row">
                <div className="sm-text"><strong>{label(row.label)}</strong><small>{label(row.hint)}</small></div>
                {row.kind === "toggle"
                  ? <Toggle on={value as boolean} label={label(row.label)} onChange={(v) => set({ [row.key]: v })} />
                  : <div className="sm-slide"><Slider value={value as number} label={label(row.label)} onChange={(v) => set({ [row.key]: v })} /><output>{value}%</output></div>}
              </li>
            );
          })}
        </ul>
        <p className="st-toast sm-toast" role="status">{justSaved ? t("saved") : ""}</p>
        <div className="sm-actions">
          <button type="button" className="sm-btn" onClick={reset}><b>{t("reset")}</b><small>{t("resetHint")}</small></button>
          <button type="button" className="sm-btn sm-save" onClick={save}><b>{t("save")}</b><small>{t("saveHint")}</small></button>
        </div>
      </section>
    </div>
  );
}
