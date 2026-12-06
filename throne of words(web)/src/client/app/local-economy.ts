import type { Coins, Cups, DebitResult, EconomyService, LedgerEntry } from "../../shared/economy";

interface Balance { coins: Coins; cups: Cups }

const KEY = "tow.wallet.v1";

/**
 * Browser-local stand-in for the server economy (same EconomyService port), so Offline is playable
 * before accounts exist. The server implementation replaces it later without UI changes.
 */
export class LocalEconomyService implements EconomyService {
  constructor(private readonly storage: Pick<Storage, "getItem" | "setItem">, private readonly startingCoins: Coins) {}

  private load(): Balance {
    try {
      const raw = this.storage.getItem(KEY);
      if (raw) {
        const b = JSON.parse(raw) as Partial<Balance>;
        if (Number.isInteger(b.coins) && Number.isInteger(b.cups)) return { coins: b.coins as Coins, cups: b.cups as Cups };
      }
    } catch { /* corrupted or unavailable storage: start fresh */ }
    return { coins: this.startingCoins, cups: 0 };
  }

  private save(b: Balance): void {
    try { this.storage.setItem(KEY, JSON.stringify(b)); } catch { /* storage unavailable: balance lives for this session only */ }
  }

  async getBalance() {
    return this.load();
  }

  async record(entry: LedgerEntry): Promise<void> {
    const b = this.load();
    this.save({ coins: b.coins + entry.coinsDelta, cups: Math.max(0, b.cups + entry.cupsDelta) });
  }

  async debitCoins(playerId: string, amount: Coins, reason: string, at: number): Promise<DebitResult> {
    const b = this.load();
    if (b.coins < amount) return { ok: false, reason: "insufficient_funds" };
    await this.record({ playerId, coinsDelta: -amount, cupsDelta: 0, reason, at });
    return { ok: true, balanceAfter: b.coins - amount };
  }
}
