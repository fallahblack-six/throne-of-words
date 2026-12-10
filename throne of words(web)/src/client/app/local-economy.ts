import type { Coins, DebitResult, EconomyService, LedgerEntry, WalletBalance } from "../../shared/economy";

const KEY = "tow.wallet.v1";

/**
 * Browser-local stand-in for the server economy (same EconomyService port): the ONE wallet used by
 * Offline (Battle), the Wheel of Fortune and every counter. The server implementation replaces it later without UI changes.
 */
export class LocalEconomyService implements EconomyService {
  constructor(private readonly storage: Pick<Storage, "getItem" | "setItem">, private readonly startingCoins: Coins) {}

  private load(): WalletBalance {
    try {
      const raw = this.storage.getItem(KEY);
      if (raw) {
        const b = JSON.parse(raw) as Partial<WalletBalance>;
        // wallets saved before diamonds existed start with 0 diamonds
        if (Number.isInteger(b.coins) && Number.isInteger(b.cups)) return { coins: b.coins!, cups: b.cups!, diamonds: Number.isInteger(b.diamonds) ? b.diamonds! : 0 };
      }
    } catch { /* corrupted or unavailable storage: start fresh */ }
    return { coins: this.startingCoins, cups: 0, diamonds: 0 };
  }

  private save(b: WalletBalance): void {
    try { this.storage.setItem(KEY, JSON.stringify(b)); } catch { /* storage unavailable: balance lives for this session only */ }
  }

  async getBalance(): Promise<WalletBalance> {
    return this.load();
  }

  async record(entry: LedgerEntry): Promise<void> {
    const b = this.load();
    this.save({ coins: b.coins + entry.coinsDelta, cups: Math.max(0, b.cups + entry.cupsDelta), diamonds: Math.max(0, b.diamonds + (entry.diamondsDelta ?? 0)) });
  }

  async debitCoins(playerId: string, amount: Coins, reason: string, at: number): Promise<DebitResult> {
    const b = this.load();
    if (b.coins < amount) return { ok: false, reason: "insufficient_funds" };
    await this.record({ playerId, coinsDelta: -amount, cupsDelta: 0, reason, at });
    return { ok: true, balanceAfter: b.coins - amount };
  }
}
