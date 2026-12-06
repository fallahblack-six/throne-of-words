# Offline UI (phase 4)

- Menu: approved art as background, real buttons on hotspots (`src/client/ui/menu.ts`). Offline room and "Join the Adventure" enter a match directly; language button toggles fa/en; other buttons show "not available yet".
- Entry: `src/client/app/offline-game.ts` loads the bank, charges the entry fee (EconomyService port), creates the match. Failed load = no charge; insufficient coins = no entry.
- Match: `ui/match-screen.ts` (card letter + category, real countdown from the engine deadline, word input, scores, last-card result) and `ui/result-view.ts` (final result, balance). Win/loss/quit change no coins or cups.
- Wallet: `LocalEconomyService` (localStorage) stands in for the server. `data/config/wallet.json` starting balance is PROVISIONAL.
- Validation: one validator per match serves player and bot (`tests/offline-validation.test.ts`).
