import { CATEGORY_IDS, VALID_STATUSES, type VocabFile } from "./types";

export interface ValidationIssue {
  readonly path: string;
  readonly message: string;
}

/** Structural validation of a word bank. Does not modify or "fix" data. */
export function validateVocabularyFile(file: VocabFile): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const catKeys = Object.keys(file.categories);
  if (catKeys.length !== CATEGORY_IDS.length || !CATEGORY_IDS.every((c) => catKeys.includes(c))) {
    issues.push({ path: "categories", message: "must contain exactly the 10 fixed categories" });
  }
  file.entries.forEach((e, i) => {
    const subs = file.categories[e.category_id]?.subcategories;
    if (!subs || !(e.subcategory_id in subs)) {
      issues.push({ path: `entries[${i}]`, message: `unknown subcategory ${e.category_id}.${e.subcategory_id}` });
    }
    if (!e.word || !e.normalized) issues.push({ path: `entries[${i}]`, message: "empty word" });
  });
  return issues;
}

export function countSubcategories(file: VocabFile): number {
  return Object.values(file.categories).reduce((n, c) => n + Object.keys(c.subcategories).length, 0);
}

const valid = new Set<string>(VALID_STATUSES);
export function isAcceptedStatus(status: string): boolean {
  return valid.has(status);
}
