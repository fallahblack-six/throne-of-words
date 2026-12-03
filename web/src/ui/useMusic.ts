import { useEffect, useRef } from "react";
import { musicUrl } from "./assets";

/** Loops background music while enabled, at its own volume (0-100). Browsers block autoplay, so it starts on the first tap. */
export function useMusic(enabled: boolean, volume = 60) {
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (typeof Audio === "undefined") return;
    if (!audio.current) {
      audio.current = new Audio(musicUrl);
      audio.current.loop = true;
    }
    audio.current.volume = Math.min(1, Math.max(0, volume / 100));
  }, [volume]);

  useEffect(() => {
    if (typeof Audio === "undefined" || !audio.current) return;
    const a = audio.current;
    const start = () => { try { void Promise.resolve(a.play()).catch(() => {}); } catch { /* ignore */ } };
    if (!enabled) { a.pause(); return; }
    start();
    window.addEventListener("pointerdown", start, { once: true });
    return () => window.removeEventListener("pointerdown", start);
  }, [enabled]);
}
