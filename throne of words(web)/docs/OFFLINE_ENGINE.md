# Offline engine (player vs bot)

Code: `src/shared/offline/`. Settings: `data/config/offline.json`. Economy: `src/shared/economy/offline-entry.ts`.

## Owner-approved rules (implemented)
- Player and bot compete **simultaneously** on the **same card**; the first correct word takes the card's point.
- One Offline room. Entry costs coins. Beating the bot gives **no coins and no cups**.
- Quitting is a **loss** and costs **no cups** (the entry fee is not refunded).
- The 7-day word lock does **not** apply. There is no local multi-player mode.
- 10 categories and 52 subcategories are kept (cards use categories by default; `cardLevel: "subcategory"` uses the 52).

## Settings that are NOT final
All values in `data/config/offline.json` are **provisional** (see its `meta` block): entry fee, cards per match, time per card, points per card, tie-break limit, minimum words per card, bot answer chance and speed. Change the JSON; no code change is needed. `parseOfflineConfig` validates it.

## Design choices awaiting owner confirmation
- A "round" is one dealt card; a card nobody answers in time gives no point (legacy counted only answered cards).
- Tie after the regular cards: sudden-death cards (up to `maxSuddenDeathCards`), then a draw.
- Words must exactly match the bank (no plural guessing); a word may be reused in later cards.

## Components
| Piece | Role |
|---|---|
| `engine.ts` | Pure state machine: `(state, player, action, clock) -> state`. Actions: `submit_word`, `tick`, `forfeit`. |
| `card-pool.ts` | Builds dealable cards from a bank; seeded dealer, never the same card twice in a row. |
| `word-validator.ts` | Letter + category check against the bank (language-aware normalization). |
| `bot.ts` | Independent participant: only *plans* an answer; it goes through the same action and validator as a human. |
| `session.ts` | Owns state, replays bot answers and card expiry at their logical times (no timers; poll `advance()`). |
| `factory.ts` | Wires everything: `createOfflineMatch(...)`. |

## Flow (server-transferable)
1. Server calls `chargeOfflineEntry(economy, playerId, fee, clock)` (atomic debit). Insufficient funds -> no match.
2. Server creates the session with a random `seed`, polls `advance()`, forwards player actions.
3. On finish: `settleOfflineMatch()` (always 0 coins, 0 cups).

## Reuse for other rooms
The engine contract is `MatchEngine` (shared). Online rooms get their own engine/rules modules registered through `RoomRules`; the card pool, validator and economy ports are reusable. Only Offline contains a bot.
