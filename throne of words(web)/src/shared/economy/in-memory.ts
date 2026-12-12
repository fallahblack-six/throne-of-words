import { computeBalance } from "./rules";
import type { ApplyResult, Coins, Cups, Diamonds, EconomyService, Transaction, WalletBalance } from "./types";

/** Reference implementation for tests and local development. The real one lives on the server. */
export class InMemoryEconomyService implements EconomyService {
  readonly ledger: Transaction[] = [];
  private readonly balances = new Map<string, WalletBalance>();
  private readonly applied = new Set<string>();

  constructor(initial: Readonly<Record<string, { coins: Coins; cups: Cups; diamonds?: Diamonds }>> = {}) {
    for (const [id, b] of Object.entries(initial)) this.balances.set(id, { diamonds: 0, ...b });
  }

  async getBalance(playerId: string): Promise<WalletBalance> {
    return { ...(this.balances.get(playerId) ?? { coins: 0, cups: 0, diamonds: 0 }) };
  }

  async apply(tx: Transaction): Promise<ApplyResult> {
    const before = this.balances.get(tx.playerId) ?? { coins: 0, cups: 0, diamonds: 0 };
    const res = computeBalance(before, tx, this.applied.has(tx.id));
    if (!res.ok) return res;
    this.balances.set(tx.playerId, res.balance);
    this.applied.add(tx.id);
    this.ledger.push(tx);
    return res;
  }
}
