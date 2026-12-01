import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { CATEGORY_IDS, VALID_STATUSES, type VocabFile } from "./types";

const path = (f: string) => new URL(`../../../vocabulary/${f}`, import.meta.url);
const read = (f: string) => JSON.parse(readFileSync(path(f), "utf-8")) as VocabFile;
const isValid = (s: string) => (VALID_STATUSES as readonly string[]).includes(s);

describe("Persian vocabulary is unchanged", () => {
  it("matches the original uploaded file byte for byte", () => {
    const hash = createHash("sha256").update(readFileSync(path("fa.json"))).digest("hex");
    expect(hash).toBe("b806dec856806304c4f1e5c2cadfa6290cc858b162ecd331f1551b6373e55749");
  });
});

describe.each([
  ["fa.json", 10216, 9904],
  ["en.json", 1290, 1140],
])("%s structure", (file, total, unique) => {
  const v = read(file);
  it("keeps every entry (nothing deleted) and the expected counts", () => {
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

describe("English semantic validation", () => {
  const v = read("en.json");
  const valid = v.entries.filter((e) => isValid(e.status));
  const inSub = (sub: string) => new Set(valid.filter((e) => `${e.category_id}.${e.subcategory_id}` === sub).map((e) => e.normalized));

  it("every non-default status has a note", () => {
    for (const e of v.entries) if (e.status !== "curated_candidate") expect(e.note, e.word).toBeTruthy();
  });
  it("lion is no longer a valid aquatic animal but is still a valid wild animal", () => {
    expect(inSub("ANIMAL.AQUATIC").has("lion")).toBe(false);
    expect(inSub("ANIMAL.WILD").has("lion")).toBe(true);
  });
  // Independent anti-list (written separately from the audit script): words that must never be valid in these subcategories.
  const forbidden: Record<string, string[]> = {
    "ANIMAL.AQUATIC": ["lion", "tiger", "elephant", "eagle", "cat", "dog", "snake", "bee"],
    "ANIMAL.BIRDS": ["dolphin", "shark", "lion", "snake", "bee", "cat", "frog"],
    "ANIMAL.INSECTS_ARTHROPODS": ["lion", "eagle", "dolphin", "snake", "frog", "cat"],
    "ANIMAL.REPTILES_AMPHIBIANS": ["lion", "eagle", "dolphin", "bee", "cat", "sea", "tree", "dragon"],
    "ANIMAL.WILD": ["cat", "dog", "cow", "sheep", "wild", "dolphin", "eagle"],
    "ANIMAL.DOMESTIC": ["lion", "tiger", "wolf", "guinea", "dolphin"],
    "FOOD.FAST_FOOD": ["hot", "dog", "french", "fried", "and", "rings"],
    "FOOD.DAIRY": ["ice", "sour", "cottage", "blue", "goat", "whipped"],
    "SPACE.GALAXIES_NEBULAE": ["black", "hole", "crab", "eagle", "ring", "orion", "pulsar", "supernova"],
    "SPACE.SPACECRAFT_EQUIPMENT": ["space", "station", "solar", "panel", "mars"],
    "JOB.ARTS_SPORTS_ENTERTAINMENT": ["soccer", "tennis", "basketball"],
    "JOB.INDUSTRY_PRODUCTION": ["factory", "warehouse", "worker", "assembly"],
    "BODY_PART.EXTERNAL": ["stomach", "brain", "heart", "liver", "kidney"],
    "BODY_PART.INTERNAL": ["spinal", "cord", "nose", "hand", "foot"],
    "VEHICLE.LAND": ["fire", "police", "engine", "go", "airplane", "boat"],
    "VEHICLE.SEA": ["jet", "ski", "fishing", "cruise", "car"],
    "VEHICLE.AIR": ["hot", "air", "balloon", "car", "boat"],
    "PLANT.MEDICINAL": ["vera", "balm", "lemon"],
    "PLANT.ORNAMENTAL": ["snake", "plant", "peace", "spider", "rubber"],
  };
  it.each(Object.entries(forbidden))("%s contains no forbidden valid words", (sub, words) => {
    const set = inSub(sub);
    for (const w of words) expect(set.has(w), `${w} in ${sub}`).toBe(false);
  });
  it("valid-word totals are consistent with the statistics block", () => {
    expect(valid.length).toBe(1099);
    expect(new Set(valid.map((e) => e.normalized)).size).toBe(1021);
  });
});
