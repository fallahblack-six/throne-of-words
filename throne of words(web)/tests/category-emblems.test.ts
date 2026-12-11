import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CATEGORY_IDS } from "../src/shared/vocabulary";
import { CATEGORY_EMBLEM_SIZE, categoryEmblemFile, categoryEmblemPath } from "../src/client/ui/category-emblem";

const file = (id: string): string => fileURLToPath(new URL(`../public/${categoryEmblemPath(id)}`, import.meta.url));
const vocab = (lang: string) => JSON.parse(readFileSync(fileURLToPath(new URL(`../data/vocabulary/${lang}.json`, import.meta.url)), "utf8"));

describe("Main category emblems", () => {
  it("one emblem per main category, in the fixed order", () => {
    expect(CATEGORY_IDS.join(",")).toBe("ANIMAL,COLOR,FOOD,SPACE,JOB,OBJECT,BODY_PART,PLACE,PLANT,VEHICLE");
    for (const id of CATEGORY_IDS) expect(categoryEmblemFile(id)).toBe(`${id}.png`);
  });
  it("every file is a transparent PNG of the same size", () => {
    for (const id of CATEGORY_IDS) {
      expect(existsSync(file(id))).toBe(true);
      const b = readFileSync(file(id));
      expect(b.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
      expect(b[25]).toBe(6);
      expect([b.readUInt32BE(16), b.readUInt32BE(20)]).toEqual([CATEGORY_EMBLEM_SIZE.w, CATEGORY_EMBLEM_SIZE.h]);
    }
  });
  it("no duplicate images", () => {
    expect(new Set(CATEGORY_IDS.map((id) => createHash("sha256").update(readFileSync(file(id))).digest("hex"))).size).toBe(10);
  });
  it("works the same in Persian and English (same category ids)", () => {
    for (const lang of ["fa", "en"]) for (const id of Object.keys(vocab(lang).categories)) expect(categoryEmblemFile(id)).toBe(`${id}.png`);
  });
  it("no emblem for subcategories or unknown ids", () => {
    for (const id of ["WILD", "BIRDS", "", "animal", "X"]) expect(categoryEmblemFile(id)).toBeNull();
  });
});
