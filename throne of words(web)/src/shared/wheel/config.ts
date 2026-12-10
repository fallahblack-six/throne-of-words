export type PrizeKind = "coins" | "diamonds";
export interface Prize { readonly id: string; readonly kind: PrizeKind; readonly amount: number; readonly chance: number }
export interface Segment { readonly id: string; readonly kind: PrizeKind | "chest"; readonly amount: number; readonly chance: number }
export interface WheelConfig { readonly freeSpinsPerDay: number; readonly segments: readonly Segment[]; readonly chest: readonly Prize[] }

const posInt = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0;

function checkChances(list: readonly { chance: number }[], what: string): void {
  if (list.some((x) => !Number.isInteger(x.chance) || x.chance < 0)) throw new Error(`${what}: every chance must be a whole number >= 0.`);
  const sum = list.reduce((a, x) => a + x.chance, 0);
  if (sum !== 100) throw new Error(`${what}: chances must sum to exactly 100 (got ${sum}).`);
}

/** Validates data/config/wheel.json: 6 segments, one chest, positive amounts, each chance list sums to 100. */
export function parseWheelConfig(raw: unknown): WheelConfig {
  const r = raw as Partial<WheelConfig>;
  if (!posInt(r.freeSpinsPerDay)) throw new Error("freeSpinsPerDay must be a positive integer.");
  const segments = r.segments ?? [];
  const chest = r.chest ?? [];
  if (segments.length !== 6) throw new Error("The wheel must have exactly 6 segments.");
  if (segments.filter((s) => s.kind === "chest").length !== 1) throw new Error("The wheel must have exactly one Lucky Chest.");
  for (const s of segments) if (s.kind !== "chest" && (!posInt(s.amount) || (s.kind !== "coins" && s.kind !== "diamonds"))) throw new Error(`Bad segment ${s.id}.`);
  if (chest.length === 0) throw new Error("The Lucky Chest needs prizes.");
  for (const p of chest) if (!posInt(p.amount) || (p.kind !== "coins" && p.kind !== "diamonds")) throw new Error(`Bad chest prize ${p.id}.`);
  checkChances(segments, "segments");
  checkChances(chest, "chest");
  return { freeSpinsPerDay: r.freeSpinsPerDay, segments, chest };
}

/** Weighted pick; `u` is a uniform number in [0, 1). Zero-chance entries are never picked. */
export function pickWeighted<T extends { chance: number }>(list: readonly T[], u: number): number {
  let x = Math.min(Math.max(u, 0), 0.999999) * 100;
  for (let i = 0; i < list.length; i++) { if (x < list[i]!.chance) return i; x -= list[i]!.chance; }
  return list.findIndex((e) => e.chance > 0);
}
