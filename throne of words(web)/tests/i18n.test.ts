import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { STRINGS } from "../src/client/ui/strings";

const root = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const art = JSON.parse(readFileSync(root("data/config/art-text.json"), "utf8")) as Record<string, { art: string; live?: unknown; text: { key: string; sub?: string }[]; disc?: { key: string }[]; tiles?: { label: string }[] }>;
const screens = Object.entries(art).filter(([k]) => !k.startsWith("_"));

describe("One language system for every visible text", () => {
  it("Persian and English have exactly the same keys, none empty", () => {
    const en = Object.keys(STRINGS.en).sort(), fa = Object.keys(STRINGS.fa).sort();
    expect(fa).toEqual(en);
    for (const k of en) { expect(STRINGS.en[k as keyof typeof STRINGS.en], `en.${k}`).toBeTruthy(); expect(STRINGS.fa[k as keyof typeof STRINGS.fa], `fa.${k}`).toBeTruthy(); }
  });
  it("every label painted on the art has a Persian and an English text", () => {
    for (const [, c] of screens) for (const l of [...c.text, ...(c.disc ?? [])] as { key: string; sub?: string }[]) for (const k of [l.key, l.sub].filter(Boolean) as string[]) {
      expect(STRINGS.fa[k as keyof typeof STRINGS.fa], `fa.${k}`).toBeTruthy();
      expect(STRINGS.en[k as keyof typeof STRINGS.en], `en.${k}`).toBeTruthy();
    }
  });
  it("both art variants exist for every screen (Persian = same art, English letters erased)", () => {
    for (const [, c] of screens) {
      expect(existsSync(root(`public/assets/desktop/${c.art}-fa.webp`)), c.art).toBe(true);
      expect(existsSync(root(`public/assets/desktop/${c.live ? `${c.art}-en` : c.art}.webp`)), c.art).toBe(true);
    }
  });
  it("no visible text is written directly in screen code (all of it comes from the language files)", () => {
    const dir = root("src/client/ui");
    const offenders: string[] = [];
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".ts") && !n.endsWith("strings.ts"))) {
      readFileSync(`${dir}/${f}`, "utf8").split("\n").forEach((line, i) => {
        // language names in their own language (English, فارسی, العربية) are the only exception
        if (/"[^"]*[\u0600-\u06FF][^"]*"/.test(line) && !/name: "/.test(line)) offenders.push(`${f}:${i + 1}`);
      });
    }
    expect(offenders).toEqual([]);
  });
  it("Persian text is drawn in place: no translation plates or covering backgrounds", () => {
    const css = readFileSync(root("src/client/style.css"), "utf8");
    expect(css).not.toMatch(/fa-plate|hub-fa-back/);
    const rule = (sel: string) => css.match(new RegExp(`${sel.replace(".", "\\.")} \\{[^}]*\\}`))?.[0] ?? "";
    expect(rule(".art-text")).not.toMatch(/background/);
    expect(rule(".hub-fa")).not.toMatch(/background/);
    expect(existsSync(root("src/client/ui/plates.ts"))).toBe(false);
  });
});
