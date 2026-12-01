import { describe, expect, it } from "vitest";
import { STRING_TABLES, translate } from "./strings";

describe("i18n", () => {
  it("Persian has exactly the same keys as English and no empty strings", () => {
    expect(Object.keys(STRING_TABLES.fa).sort()).toEqual(Object.keys(STRING_TABLES.en).sort());
    for (const t of [STRING_TABLES.en, STRING_TABLES.fa]) for (const v of Object.values(t)) expect(v.trim()).not.toBe("");
  });
  it("pending languages (Turkish, Arabic) fall back to English instead of pretending to be translated", () => {
    expect(translate("tr", "settings")).toBe(STRING_TABLES.en.settings);
    expect(translate("ar", "settings")).toBe(STRING_TABLES.en.settings);
    expect(translate("fa", "settings")).toBe(STRING_TABLES.fa.settings);
  });
});
