# Architecture

## Principles
1. **Server is the authority.** For the 9 online rooms the server validates words, turns, time and results. The browser sends intents and renders confirmed state.
2. **One shared engine, per-room rules.** Rooms differ only by their `RoomRules`; the engine is common.
3. **Logic is separate from UI, economy, player data and server.** Each has its own module under `src/shared/` (or `client/`, `server/`).
4. **Data is separate from code.** Word banks live in `data/vocabulary/`.
5. **Never invent rules.** Rules for a room stay `pending` until specified; requesting them throws `RulesNotSpecifiedError`.

## Dependency rules (enforced by `tests/architecture.test.ts`)
```
client ──► shared ◄── server        (client and server never import each other)
```
Also: no source file may exceed 200 lines.

## Modules (`src/shared/`)
- `rooms/` — fixed catalog of the 10 rooms (only **Offline** is `bot`, the other 9 are `online`) and the rules registry.
- `engine/` — `MatchEngine` contract, `Clock` (server-owned time), `ActionResult`.
- `economy/` — types, `EconomyService` port, and the final Offline rule: entry fee charged, **0 coins and 0 cups reward**. No other numbers exist yet.
- `player/` — `PlayerAccount` and `PlayerRepository` port.
- `protocol/` — versioned client/server messages and `GameTransport` port.
- `vocabulary/` — languages (fa, en available; tr, ar planned), bank types, per-language normalization, validation, word index.

## Word banks
`fa.json` and `en.json` are byte-identical to the verified legacy files (SHA-256 pinned in tests). 10 categories and 52 subcategories are verified. Only entries with an accepted status count as valid answers (English has rejected entries kept in the file for audit). To add Turkish or Arabic: add `data/vocabulary/<code>.json`, set the language to `available`, and add its normalization rule.

- `offline/` — Offline match engine, card pool, validator, bot, session (see `OFFLINE_ENGINE.md`). Independent of `economy/` (enforced by a test).

## Not built yet
Online server, the 9 online rooms' rules, real UI, mobile UI, Turkish/Arabic banks, final economy values.
