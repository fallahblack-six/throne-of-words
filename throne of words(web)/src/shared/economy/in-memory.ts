import type { Coins, Cups, DebitResult, EconomyService, LedgerEntry, WalletBalance } from "./types";

/** Reference implementation for tests and local development. The real one lives on the server. */
export class InMemoryEconomyService implements EconomyService {
  readonly ledger: LedgerEntry[] = [];
  private readonly balances = new Map<string, WalletBalance>();

  constructor(initial: Readonly<Record<string, { coins: Coins; cups: Cups; diamonds?: number }>> = {}) {
    for (const [id, b] of Object.entries(initial)) this.balances.set(id, { diamonds: 0, ...b });
  }

  async getBalance(playerId: string): Promise<WalletBalance> {
    return { ...(this.balances.get(playerId) ?? { coins: 0, cups: 0, diamonds: 0 }) };
  }

  async record(entry: LedgerEntry): Promise<void> {
    const b = this.balances.get(entry.playerId) ?? { coins: 0, cups: 0, diamonds: 0 };
    this.balances.set(entry.playerId, { coins: b.coins + entry.coinsDelta, cups: Math.max(0, b.cups + entry.cupsDelta), diamonds: b.diamonds + (entry.diamondsDelta ?? 0) });
    this.ledger.push(entry);
  }

  async debitCoins(playerId: string, amount: Coins, reason: string, at: number): Promise<DebitResult> {
    const b = this.balances.get(playerId) ?? { coins: 0, cups: 0, diamonds: 0 };
    if (b.coins < amount) return { ok: false, reason: "insufficient_funds" };
    await this.record({ playerId, coinsDelta: -amount, cupsDelta: 0, reason, at });
    return { ok: true, balanceAfter: b.coins - amount };
  }
}
