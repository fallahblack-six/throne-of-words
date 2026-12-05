export const CATEGORY_IDS = [
  "ANIMAL", "COLOR", "FOOD", "SPACE", "JOB",
  "OBJECT", "BODY_PART", "PLACE", "PLANT", "VEHICLE",
] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

/** Only these statuses may be accepted as valid answers. */
export const VALID_STATUSES = ["curated_candidate", "reassigned", "needs_subcategory_review"] as const;

export type EntryStatus =
  | (typeof VALID_STATUSES)[number]
  | "rejected_fragment"
  | "rejected_wrong_category"
  | "rejected_wrong_subcategory";

export interface VocabEntry {
  readonly word: string;
  readonly normalized: string;
  readonly initial_letter: string;
  readonly category_id: CategoryId;
  readonly subcategory_id: string;
  readonly status: EntryStatus;
  readonly sources: readonly string[];
}

export interface VocabCategory {
  readonly name: string;
  readonly subcategories: Readonly<Record<string, string>>;
}

export interface VocabFile {
  readonly schema_version: string;
  readonly language: string;
  readonly project: string;
  readonly categories: Readonly<Record<string, VocabCategory>>;
  readonly entries: readonly VocabEntry[];
}
