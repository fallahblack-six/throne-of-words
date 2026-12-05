// Regenerates assets/manifest.json from the legacy repo files (read-only: nothing is copied).
// Usage: node scripts/build-assets-manifest.mjs
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const SOURCES = [
  ["web/public/assets/desktop", "approved-desktop-art"],
  ["design/reference", "approved-reference-image"],
  ["web/public/assets/audio", "audio"],
  ["web/public/assets/legacy", "legacy-extracted-art"],
];
const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});

const assets = [];
for (const [dir, kind] of SOURCES) {
  for (const p of walk(join(ROOT, dir)).sort()) {
    const buf = readFileSync(p);
    assets.push({
      source: relative(ROOT, p), kind, bytes: buf.length,
      sha256: createHash("sha256").update(buf).digest("hex"),
      transfer: "identified-not-copied",
    });
  }
}
writeFileSync(new URL("../assets/manifest.json", import.meta.url), JSON.stringify({ generated_by: "scripts/build-assets-manifest.mjs", assets }, null, 2) + "\n");
console.log(`${assets.length} assets listed`);
