import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = fileURLToPath(new URL("../src/", import.meta.url));

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : p.endsWith(".ts") ? [p] : [];
  });
}
const importsOf = (f: string) =>
  [...readFileSync(f, "utf8").matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1] as string);

describe("architecture boundaries", () => {
  it("shared/ never imports from client/ or server/", () => {
    for (const f of files(join(SRC, "shared"))) {
      for (const i of importsOf(f)) expect(i, f).not.toMatch(/(client|server)/);
    }
  });
  it("server/ never imports from client/, and client/ never imports from server/", () => {
    for (const f of files(join(SRC, "server"))) for (const i of importsOf(f)) expect(i, f).not.toMatch(/client/);
    for (const f of files(join(SRC, "client"))) for (const i of importsOf(f)) expect(i, f).not.toMatch(/server/);
  });
  it("economy and offline engine stay independent of each other", () => {
    for (const f of files(join(SRC, "shared", "economy"))) for (const i of importsOf(f)) expect(i, f).not.toMatch(/\.\.\/offline/);
    for (const f of files(join(SRC, "shared", "offline"))) for (const i of importsOf(f)) expect(i, f).not.toMatch(/economy/);
  });
  it("no source file exceeds 200 lines", () => {
    for (const f of files(SRC)) expect(readFileSync(f, "utf8").split("\n").length, f).toBeLessThanOrEqual(200);
  });
});
