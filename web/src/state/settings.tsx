import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { LANGUAGES } from "../vocabulary/languages";
import type { LanguageCode } from "../vocabulary/types";
import { translate, type StringKey } from "../i18n/strings";

export interface Settings {
  language: LanguageCode;
  music: boolean;
  sound: boolean;
}

export const DEFAULT_SETTINGS: Settings = { language: "en", music: true, sound: true };
const KEY = "throne_settings_v1";

/** Only languages with real vocabulary can be selected; pending ones fall back to English. */
export function sanitizeSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Settings>;
  const lang = r.language && LANGUAGES[r.language]?.status === "available" ? r.language : DEFAULT_SETTINGS.language;
  return {
    language: lang,
    music: typeof r.music === "boolean" ? r.music : DEFAULT_SETTINGS.music,
    sound: typeof r.sound === "boolean" ? r.sound : DEFAULT_SETTINGS.sound,
  };
}

function load(): Settings {
  try {
    return sanitizeSettings(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface Ctx {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  t: (key: StringKey) => string;
}
const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      /* storage may be unavailable; settings just won't persist */
    }
    document.documentElement.lang = settings.language;
    document.documentElement.dir = LANGUAGES[settings.language].dir;
  }, [settings]);

  const value = useMemo<Ctx>(
    () => ({
      settings,
      update: (patch) => setSettings((s) => sanitizeSettings({ ...s, ...patch })),
      t: (key) => translate(settings.language, key),
    }),
    [settings],
  );
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}
