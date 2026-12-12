import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { EMBLEM_LETTERS, EMBLEM_SIZE, emblemFile, emblemPath } from "../src/client/ui/letter-emblem";

const file = (l: string): string => fileURLToPath(new URL(`../public/${emblemPath(l)}`, import.meta.url));
/** Reads width, height, colour type and the IDAT payload hash of a PNG. */
const png = (buf: Buffer) => ({ sig: buf.subarray(0, 8).toString("hex"), w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), colorType: buf[25] });

describe("Offline letter emblems (English A-Z)", () => {
  it("covers exactly the 26 letters A-Z", () => {
    expect(EMBLEM_LETTERS.join("")).toBe("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  });
  it("every letter has its own file, transparent PNG, all the same size", () => {
    for (const l of EMBLEM_LETTERS) {
      expect(emblemFile(l)).toBe(`${l}.png`);
      expect(existsSync(file(l))).toBe(true);
      const p = png(readFileSync(file(l)));
      expect(p.sig).toBe("89504e470d0a1a0a");
      expect(p.colorType).toBe(6); // RGBA
      expect([p.w, p.h]).toEqual([EMBLEM_SIZE.w, EMBLEM_SIZE.h]);
    }
  });
  it("no two letters share the same image", () => {
    const hashes = new Set(EMBLEM_LETTERS.map((l) => createHash("sha256").update(readFileSync(file(l))).digest("hex")));
    expect(hashes.size).toBe(26);
  });
  it("picks the emblem of the letter shown, case-insensitive", () => {
    expect(emblemFile("a")).toBe("A.png");
    expect(emblemFile(" z ")).toBe("Z.png");
    expect(emblemPath("Q")).toBe("assets/letters/en/Q.png");
  });
  it("no emblem for Persian or anything else (text letter stays)", () => {
    for (const l of ["ب", "آ", "", "AB", "1", "é"]) expect(emblemFile(l)).toBeNull();
  });
});

import { FA_EMBLEM_LETTERS, FA_EMBLEM_SIZE, faEmblemFile, faEmblemPath, letterEmblemPath } from "../src/client/ui/letter-emblem";
import { PLAY_LETTER_EMBLEM_FA } from "../src/client/ui/match-screen";

const faFile = (l: string): string => fileURLToPath(new URL(`../public/${faEmblemPath(l)}`, import.meta.url));

describe("Offline letter emblems (Persian)", () => {
  it("has 32 letters (alef and alef-madda share one), each with its own transparent PNG of the same size", () => {
    expect(FA_EMBLEM_LETTERS.length).toBe(32);
    for (const l of FA_EMBLEM_LETTERS) {
      expect(existsSync(faFile(l))).toBe(true);
      const b = readFileSync(faFile(l));
      expect(b.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
      expect(b[25]).toBe(6);
      expect([b.readUInt32BE(16), b.readUInt32BE(20)]).toEqual([FA_EMBLEM_SIZE.w, FA_EMBLEM_SIZE.h]);
    }
  });
  it("no two letters share the same image", () => {
    expect(new Set(FA_EMBLEM_LETTERS.map((l) => createHash("sha256").update(readFileSync(faFile(l))).digest("hex"))).size).toBe(32);
  });
  it("every Persian initial letter in the word bank has an emblem (including alef-madda)", () => {
    const bank = JSON.parse(readFileSync(fileURLToPath(new URL("../data/vocabulary/fa.json", import.meta.url)), "utf8")) as { entries: { initial_letter: string }[] };
    const initials = [...new Set(bank.entries.map((e) => e.initial_letter))];
    const missing = initials.filter((l) => faEmblemFile(l) === null);
    expect(missing).toEqual([]);
  });
  it("maps letters to the right file and Arabic look-alikes to the Persian letter", () => {
    expect(faEmblemFile("آ")).toBe("0622.png");
    expect(faEmblemFile("ا")).toBe("0622.png"); // alef and alef-madda are one letter: both show the alef-madda emblem
    expect(faEmblemFile("ک")).toBe("06a9.png");
    expect(faEmblemFile("ك")).toBe("06a9.png");
    expect(faEmblemFile("ي")).toBe("06cc.png");
    expect(faEmblemFile("ش")).toBe("0634.png");
  });
  it("language decides which set is used", () => {
    expect(letterEmblemPath("A", "en")).toBe("assets/letters/en/A.png");
    expect(letterEmblemPath("ب", "fa")).toBe("assets/letters/fa/0628.png");
    expect(letterEmblemPath("ب", "en")).toBeNull();
    expect(letterEmblemPath("A", "fa")).toBeNull();
  });
  it("Persian slot keeps the emblem proportions", () => {
    const r = PLAY_LETTER_EMBLEM_FA;
    expect((r.x1 - r.x0) / (r.y1 - r.y0)).toBeCloseTo(520 / 560, 1);
  });
});
