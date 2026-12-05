import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildWordIndex, countSubcategories, normalizeWord, validateVocabularyFile, VALID_STATUSES,
  type LanguageCode, type VocabFile,
} from "../src/shared/vocabulary";

const load = (lang: LanguageCode) => {
  const raw = readFileSync(new URL(`../data/vocabulary/${lang}.json`, import.meta.url));
  return { raw, file: JSON.parse(raw.toString("utf8")) as VocabFile };
};

/** SHA-256 of the banks as copied from the legacy repo (vocabulary/fa.json, en.json): proves no change. */
const SOURCE_SHA256: Record<string, string> = {
  fa: "b806dec856806304c4f1e5c2cadfa6290cc858b162ecd331f1551b6373e55749",
  en: "a51fa7d1ce4700fa5b35c7a90422cf7005acf36ae03772516eef087aadca0fdf",
};

describe.each(["fa", "en"] as const)("word bank %s", (lang) => {
  const { raw, file } = load(lang);

  it("is byte-identical to the verified source", () => {
    expect(createHash("sha256").update(raw).digest("hex")).toBe(SOURCE_SHA256[lang]);
  });

  it("keeps 10 categories and 52 subcategories", () => {
    expect(Object.keys(file.categories)).toHaveLength(10);
    expect(countSubcategories(file)).toBe(52);
  });

  it("passes structural validation", () => {
    expect(validateVocabularyFile(file)).toEqual([]);
  });

  it("normalizer reproduces every entry's normalized form", () => {
    const bad = file.entries.filter((e) => normalizeWord(lang, e.word) !== e.normalized);
    expect(bad.map((e) => e.word)).toEqual([]);
  });

  it("word index accepts valid entries only", () => {
    const index = buildWordIndex(lang, file);
    const valid = file.entries.find((e) => (VALID_STATUSES as readonly string[]).includes(e.status))!;
    expect(index.isAccepted(valid.word, valid.category_id, valid.subcategory_id)).toBe(true);
    const rejected = file.entries.find((e) => e.status.startsWith("rejected_"));
    if (rejected) {
      const sameValid = file.entries.some(
        (e) => e.normalized === rejected.normalized && e.category_id === rejected.category_id &&
          (VALID_STATUSES as readonly string[]).includes(e.status),
      );
      if (!sameValid) expect(index.isAccepted(rejected.word, rejected.category_id)).toBe(false);
    }
  });
});

describe("planned languages", () => {
  it("have no normalization rules until their bank is added", () => {
    expect(() => normalizeWord("tr", "x")).toThrow();
    expect(() => normalizeWord("ar", "x")).toThrow();
  });
});
