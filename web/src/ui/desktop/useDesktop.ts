import { useEffect, useState } from "react";

/** Wide landscape screens (PC) get the new stage layout; everything else keeps the existing mobile layout. */
export const DESKTOP_QUERY = "(min-width: 900px) and (min-aspect-ratio: 5/4)";

const read = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(DESKTOP_QUERY).matches;

export function useDesktop(): boolean {
  const [desktop, setDesktop] = useState(read);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(DESKTOP_QUERY);
    const on = () => setDesktop(mq.matches);
    on();
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return desktop;
}
