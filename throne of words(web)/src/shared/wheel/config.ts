export type Prize =
  | { readonly id: string; readonly kind: "coins" | "diamonds"; readonly amount: number }
  | { readonly id: string; readonly kind: "pause"; readonly hours: number }
  | { readonly id: string; readonly kind: "respin" | "clearAll" };
export type WheelFace = "free" | "paid";
export interface WheelConfig { readonly paidPrice: string; readonly free: readonly Prize[]; readonly paid: readonly Prize[] }

export function parseWheelConfig(raw: unknown): WheelConfig {
  const r = raw as WheelConfig;
  for (const face of ["free", "paid"] as const) {
    if (r[face]?.length !== 8 || new Set(r[face].map((p) => p.id)).size !== 8) throw new Error(`The ${face} wheel needs exactly 8 different prizes.`);
  }
  return r;
}
