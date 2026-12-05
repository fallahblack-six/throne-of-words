import type { Coins, Cups } from "../economy/types";
import type { LanguageCode } from "../vocabulary/languages";

export interface PlayerAccount {
  readonly id: string;
  readonly displayName: string;
  readonly language: LanguageCode;
  readonly coins: Coins;
  readonly cups: Cups;
}

/** Persistence port. The concrete storage (database) is chosen in a later phase. */
export interface PlayerRepository {
  findById(id: string): Promise<PlayerAccount | null>;
  save(account: PlayerAccount): Promise<void>;
}
