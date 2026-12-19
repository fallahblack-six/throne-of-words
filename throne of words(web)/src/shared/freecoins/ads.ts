/**
 * Port for a REAL ad network. None is connected yet, so no ad is ever simulated and no ad reward is ever made up.
 * A future provider must resolve `completed: true` only after the ad was really watched to the end.
 */
export interface AdProvider {
  readonly available: boolean;
  show(): Promise<{ readonly completed: boolean }>;
}

export const NO_AD_PROVIDER: AdProvider = { available: false, show: async () => ({ completed: false }) };
