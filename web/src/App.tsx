import { useState } from "react";
import { SettingsProvider, useSettings } from "./state/settings";
import { BottomNav } from "./ui/components/BottomNav";
import { TopBar } from "./ui/components/TopBar";
import { MainMenu } from "./ui/screens/MainMenu";
import { Placeholder } from "./ui/screens/Placeholder";
import { Settings } from "./ui/screens/Settings";
import { PLACEHOLDER_SCREENS, type ScreenId } from "./ui/screens";
import { useMusic } from "./ui/useMusic";
import "./ui/styles.css";

function Shell() {
  const [screen, setScreen] = useState<ScreenId>("menu");
  const { settings } = useSettings();
  useMusic(settings.music);

  return (
    <div className="app">
      <TopBar go={setScreen} />
      <main className="content">
        {screen === "menu" && <MainMenu go={setScreen} />}
        {screen === "settings" && <Settings go={setScreen} />}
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
