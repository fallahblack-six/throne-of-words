import { useEffect, useState } from "react";
import { configureSfx, installButtonSounds } from "./audio/sfx";
import { SettingsProvider, useSettings } from "./state/settings";
import { BottomNav } from "./ui/components/BottomNav";
import { TopBar } from "./ui/components/TopBar";
import { DesktopMenu } from "./ui/desktop/DesktopMenu";
import { LoadingScreen } from "./ui/desktop/LoadingScreen";
import { useDesktop } from "./ui/desktop/useDesktop";
import { MainMenu } from "./ui/screens/MainMenu";
import { Placeholder } from "./ui/screens/Placeholder";
import { Settings } from "./ui/screens/Settings";
import { SettingsHub } from "./ui/screens/SettingsHub";
import { Login } from "./ui/screens/Login";
import { About } from "./ui/screens/About";
import { Guide } from "./ui/screens/Guide";
import { GuideWindow } from "./ui/windows/GuideWindow";
import { LanguagePanel, LanguageWindow } from "./ui/windows/LanguageWindow";
import { LoginWindow } from "./ui/windows/LoginWindow";
import { AboutWindow } from "./ui/windows/AboutWindow";
import { ShareWindow, SharePanel } from "./ui/windows/ShareWindow";
import { PLACEHOLDER_SCREENS } from "./ui/screens";
import { useMusic } from "./ui/useMusic";
import { useRoute } from "./ui/useRoute";
import "./ui/styles.css";

function Shell() {
  const [screen, setScreen] = useRoute();
  const [booted, setBooted] = useState(false);
  const { effective } = useSettings();
  const desktop = useDesktop();
  useMusic(effective.music, effective.musicVolume);
  useEffect(() => { configureSfx({ enabled: effective.sound, volume: effective.effectsVolume }); }, [effective.sound, effective.effectsVolume]);
  useEffect(() => installButtonSounds(), []);

  // PC (wide landscape): loading screen first, then the new stage menu. Phones keep the existing layout.
  if (desktop && !booted) return <LoadingScreen onDone={() => setBooted(true)} />;
  if (desktop && screen === "menu") return <DesktopMenu go={setScreen} />;
  // Settings menu (6 options) and its pages are full-screen royal screens with their own close/back buttons
  if (screen === "settings") return <SettingsHub go={setScreen} desktop={desktop} />;
  if (screen === "sound") return <Settings go={setScreen} desktop={desktop} />; // existing Sound Settings, unchanged
  if (screen === "login") return desktop ? <LoginWindow go={setScreen} /> : <Login go={setScreen} />;
  if (screen === "about") return desktop ? <AboutWindow go={setScreen} /> : <About go={setScreen} />;
  if (screen === "share") return desktop ? <ShareWindow go={setScreen} /> : <SharePanel go={setScreen} />;
  if (screen === "language") return desktop ? <LanguageWindow go={setScreen} /> : <LanguagePanel go={setScreen} />;
  if (screen === "guide") return desktop ? <GuideWindow go={setScreen} /> : <Guide go={setScreen} />;

  // Phone main menu: full-screen approved royal art, no legacy top bar / bottom bar.
  if (screen === "menu") return <MainMenu go={setScreen} />;

  return (
    <div className={`app${desktop ? " app-desktop" : ""}`}>
      <TopBar go={setScreen} />
      <main className="content">
        {screen in PLACEHOLDER_SCREENS && <Placeholder id={screen as keyof typeof PLACEHOLDER_SCREENS} go={setScreen} />}
      </main>
      <BottomNav current={screen} go={setScreen} />
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <Shell />
    </SettingsProvider>
  );
}
