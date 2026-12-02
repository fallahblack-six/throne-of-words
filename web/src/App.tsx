import { useState } from "react";
import { SettingsProvider, useSettings } from "./state/settings";
import { BottomNav } from "./ui/components/BottomNav";
import { TopBar } from "./ui/components/TopBar";
import { DesktopMenu } from "./ui/desktop/DesktopMenu";
import { LoadingScreen } from "./ui/desktop/LoadingScreen";
import { useDesktop } from "./ui/desktop/useDesktop";
import { MainMenu } from "./ui/screens/MainMenu";
import { Placeholder } from "./ui/screens/Placeholder";
import { Language } from "./ui/screens/Language";
import { Settings } from "./ui/screens/Settings";
import { PLACEHOLDER_SCREENS } from "./ui/screens";
import { useMusic } from "./ui/useMusic";
import { useRoute } from "./ui/useRoute";
import "./ui/styles.css";

function Shell() {
  const [screen, setScreen] = useRoute();
  const [booted, setBooted] = useState(false);
  const { settings } = useSettings();
  const desktop = useDesktop();
  useMusic(settings.music);

  // PC (wide landscape): loading screen first, then the new stage menu. Phones keep the existing layout.
  if (desktop && !booted) return <LoadingScreen onDone={() => setBooted(true)} />;
  if (desktop && screen === "menu") return <DesktopMenu go={setScreen} />;

  // Phone main menu: full-screen approved royal art, no legacy top bar / bottom bar.
  if (screen === "menu") return <MainMenu go={setScreen} />;

  return (
    <div className={`app${desktop ? " app-desktop" : ""}`}>
      <TopBar go={setScreen} />
      <main className="content">
        {screen === "settings" && <Settings go={setScreen} />}
        {screen === "language" && <Language go={setScreen} />}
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
