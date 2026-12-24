import { computeBalance, type ApplyResult, type Coins, type EconomyService, type Transaction, type WalletBalance } from "../../shared/economy";

import { accountId, remoteApply } from "./cloud-wallet";

export const WALLET_KEY = "tow.wallet.v2";
const OLD_KEY = "tow.wallet.v1";
const HISTORY = 500;

interface Saved { balance: WalletBalance; ids: string[]; history: Transaction[] }
type Store = Pick<Storage, "getItem" | "setItem">;

const valid = (b: Partial<WalletBalance> | undefined): b is WalletBalance =>
  !!b && Number.isInteger(b.coins) && Number.isInteger(b.cups);
const clean = (b: WalletBalance): WalletBalance =>
  ({ coins: Math.max(0, b.coins), cups: Math.max(0, b.cups), diamonds: Number.isInteger(b.diamonds) ? Math.max(0, b.diamonds) : 0 });

/**
 * Browser-local stand-in for the server economy (same EconomyService port): the ONE wallet used by every
 * screen and reward. Balance, used ids and history are saved in a single write, so they cannot drift apart.
 */
export class LocalEconomyService implements EconomyService {
  private readonly listeners = new Set<(b: WalletBalance) => void>();
  private readonly appliedListeners = new Set<(tx: Transaction) => void>();
  private memory: Saved | null = null; // used only when storage refuses to save

  constructor(private readonly storage: Store, private readonly startingCoins: Coins) {}

  /** Guests and each signed-in account keep separate wallets on this device; nothing moves between them. */
  private key(): string { const id = accountId(this.storage); return id ? `${WALLET_KEY}:${id}` : WALLET_KEY; }

  /** Stores the server's balance as this account's wallet and redraws the counters. */
  adopt(balance: WalletBalance): void {
    const s = this.load();
    try { this.storage.setItem(this.key(), JSON.stringify({ ...s, balance })); } catch { /* shown again after the next sync */ }
    this.refresh();
  }

  private load(): Saved {
    if (this.memory) return this.memory;
    try {
      const raw = this.storage.getItem(this.key());
      if (raw) {
        const s = JSON.parse(raw) as Partial<Saved>;
        if (valid(s.balance)) return { balance: clean(s.balance), ids: s.ids ?? [], history: s.history ?? [] };
      }
      const old = accountId(this.storage) ? null : this.storage.getItem(OLD_KEY); // keep the balance of players from the earlier version
      if (old) {
        const b = JSON.parse(old) as WalletBalance;
        if (valid(b)) return { balance: clean(b), ids: [], history: [] };
      }
    } catch { /* corrupted or unavailable storage: start fresh */ }
    return { balance: { coins: this.startingCoins, cups: 0, diamonds: 0 }, ids: [], history: [] };
  }

  /** Current balance, for drawing counters immediately. */
  snapshot(): WalletBalance { return { ...this.load().balance }; }
  transactions(): readonly Transaction[] { return this.load().history; }

  async getBalance(): Promise<WalletBalance> { return this.snapshot(); }

  async apply(tx: Transaction): Promise<ApplyResult> {
    let server: WalletBalance | null = null;
    if (accountId(this.storage) && !this.load().ids.includes(tx.id)) {
      const r = await remoteApply(tx);
      // no connection or refused: nothing changes anywhere
      if ("error" in r) return { ok: false, reason: r.error === "insufficient" ? "insufficient_funds" : "invalid" } as ApplyResult;
      server = r.balance;
    }
    const s = this.load(); // read, check and write with no await in between
    const res = server ? ({ ok: true, balance: server } as ApplyResult) : computeBalance(s.balance, tx, s.ids.includes(tx.id));
    if (!res.ok) return res;
    const next: Saved = { balance: res.balance, ids: [...s.ids, tx.id], history: [...s.history, tx].slice(-HISTORY) };
    try { this.storage.setItem(this.key(), JSON.stringify(next)); } catch { this.memory = next; }
    this.refresh();
    for (const l of this.appliedListeners) { try { l(tx); } catch { /* a listener must never break the wallet */ } }
    return res;
  }

  /** Calls `listener` for every transaction that was really applied (never for duplicates or refused ones). */
  onApplied(listener: (tx: Transaction) => void): () => void {
    this.appliedListeners.add(listener);
    return () => void this.appliedListeners.delete(listener);
  }

  /** Calls `listener` now and after every change; returns the unsubscribe function. */
  subscribe(listener: (b: WalletBalance) => void): () => void {
    this.listeners.add(listener);
    listener(this.snapshot());
    return () => void this.listeners.delete(listener);
  }

  /** Re-reads the wallet and updates every counter (also used when another tab changes it). */
  refresh(): void { for (const l of this.listeners) l(this.snapshot()); }
}
