import { CATEGORY_IDS, type CategoryId } from "../../shared/vocabulary";

/**
 * Main category emblems for the Offline gameplay screen (approved art: gold icon, laurels, purple/gold base).
 * One emblem per main category (the same in every language); no subcategory emblems yet.
 * Files: public/assets/categories/<CATEGORY_ID>.png, transparent PNG, all the same size.
 */
export const CATEGORY_EMBLEM_SIZE = { w: 344, h: 400 } as const;

export function categoryEmblemFile(id: string): string | null {
  return (CATEGORY_IDS as readonly string[]).includes(id) ? `${id as CategoryId}.png` : null;
}

export const categoryEmblemPath = (id: string): string | null => {
  const f = categoryEmblemFile(id);
  return f ? `assets/categories/${f}` : null;
};

export const categoryEmblemUrl = (id: string): string | null => {
  const p = categoryEmblemPath(id);
  return p ? new URL(`${import.meta.env.BASE_URL}${p}`, document.baseURI).href : null;
};

let preloaded = false;
export function preloadCategoryEmblems(): void {
  if (preloaded || typeof Image === "undefined") return;
  preloaded = true;
  for (const id of CATEGORY_IDS) { const img = new Image(); img.decoding = "async"; img.src = categoryEmblemUrl(id)!; }
}
