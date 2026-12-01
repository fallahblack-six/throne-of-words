export type LanguageCode = "fa" | "en" | "tr" | "ar";

export const CATEGORY_IDS = [
  "ANIMAL", "COLOR", "FOOD", "SPACE", "JOB",
  "OBJECT", "BODY_PART", "PLACE", "PLANT", "VEHICLE",
] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export interface VocabEntry {
  word: string;
  normalized: string;
  initial_letter: string;
  category_id: CategoryId;
  subcategory_id: string;
  status: string;
  sources: string[];
}

export interface VocabFile {
  schema_version: string;
  language: string;
  project: string;
  categories: Record<string, unknown>;
  entries: VocabEntry[];
  statistics: { total_memberships: number; unique_words: number };
}
