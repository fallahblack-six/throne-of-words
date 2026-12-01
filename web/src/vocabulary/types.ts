export type LanguageCode = "fa" | "en" | "tr" | "ar";

export const CATEGORY_IDS = [
  "ANIMAL", "COLOR", "FOOD", "SPACE", "JOB",
  "OBJECT", "BODY_PART", "PLACE", "PLANT", "VEHICLE",
] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

/** Only these statuses may be accepted as answers by the game. */
export const VALID_STATUSES = ["curated_candidate", "reassigned", "needs_subcategory_review"] as const;
export type EntryStatus =
  | (typeof VALID_STATUSES)[number]
  | "rejected_fragment"
  | "rejected_wrong_category"
  | "rejected_wrong_subcategory";

export interface VocabEntry {
  word: string;
  normalized: string;
  initial_letter: string;
  category_id: CategoryId;
  subcategory_id: string;
  status: EntryStatus;
  sources: string[];
  note?: string;
  previous_subcategory_id?: string;
}

export interface VocabFile {
  schema_version: string;
  language: string;
  project: string;
  categories: Record<string, unknown>;
  entries: VocabEntry[];
  statistics: { total_memberships: number; unique_words: number };
}
