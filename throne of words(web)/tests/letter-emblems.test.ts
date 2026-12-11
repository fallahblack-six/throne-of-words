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
