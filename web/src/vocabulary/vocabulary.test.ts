import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { CATEGORY_IDS, type VocabFile } from "./types";

const read = (f: string) =>
  JSON.parse(readFileSync(new URL(`../../../vocabulary/${f}`, import.meta.url), "utf-8")) as VocabFile;

describe.each([
  ["fa.json", 10216, 9904],
  ["en.json", 1290, 1140],
])("%s", (file, total, unique) => {
  const v = read(file);
  it("has the expected counts", () => {
    expect(v.entries.length).toBe(total);
    expect(new Set(v.entries.map((e) => e.normalized)).size).toBe(unique);
  });
  it("uses only the 10 fixed categories and 52 subcategories", () => {
    expect(new Set(v.entries.map((e) => e.category_id))).toEqual(new Set(CATEGORY_IDS));
    expect(new Set(v.entries.map((e) => `${e.category_id}.${e.subcategory_id}`)).size).toBe(52);
  });
  it("has no duplicates inside a subcategory and consistent initial letters", () => {
    const seen = new Set<string>();
    for (const e of v.entries) {
      const key = `${e.category_id}.${e.subcategory_id}.${e.normalized}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
      expect(e.normalized[0]).toBe(e.initial_letter);
    }
  });
});
