import { useCallback, useEffect, useState } from "react";
import { hashFor, screenFromHash, type ScreenId } from "./screens";

export function useRoute(): [ScreenId, (s: ScreenId) => void] {
  const [screen, setScreen] = useState<ScreenId>(() => screenFromHash(window.location.hash));
  useEffect(() => {
    const on = () => setScreen(screenFromHash(window.location.hash));
    window.addEventListener("popstate", on);
    window.addEventListener("hashchange", on);
    return () => { window.removeEventListener("popstate", on); window.removeEventListener("hashchange", on); };
  }, []);
  const go = useCallback((s: ScreenId) => {
    setScreen(s);
    const { pathname, search } = window.location;
    window.history.pushState(null, "", pathname + search + hashFor(s));
  }, []);
  return [screen, go];
}
