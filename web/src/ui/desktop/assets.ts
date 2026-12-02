const base = import.meta.env.BASE_URL;
/** Art for the desktop menu / loading screen (web/public/assets/desktop, built by tools/build_desktop_assets.py). */
export const deskImg = (name: string): string =>
  // absolute URL: it is also used inside CSS custom properties, where relative URLs resolve against the stylesheet
  new URL(`${base}assets/desktop/${name}.webp`, document.baseURI).href;

export function loadImage(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}
