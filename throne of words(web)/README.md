# Throne of Words — Web (v2, clean architecture)

A from-scratch rebuild of Throne of Words with a modular, testable architecture.
It is **independent** of the legacy prototype (`../index.html`) and the earlier `../web/` app: nothing there is modified or imported.

**Status:** Phase 1 (foundation) and Phase 3 (Offline engine + bot + Offline entry-fee logic) are done. No UI, no online rooms yet. See [`docs/OFFLINE_ENGINE.md`](docs/OFFLINE_ENGINE.md).

## Platform
Web Desktop first. The UI layer is isolated from game logic so a mobile UI can be added later without touching `src/shared/`.

## Quick start
```bash
cd "throne of words(web)"
npm install
npm test          # automated tests
npm run build     # typecheck + production build -> dist/
npm run dev       # local dev server
```
Requires Node >= 20. Runtime dependencies: none. Dev dependencies: TypeScript, Vite, Vitest.

## Layout
| Path | Purpose |
|---|---|
| `src/shared/` | Pure TypeScript used by both client and server: rooms, engine contract, economy, player, protocol, vocabulary. No DOM, no I/O. |
| `src/server/` | Authoritative server contracts (implementation comes in the online phase). |
| `src/client/` | Browser UI and network transport. Never decides game outcomes. |
| `data/vocabulary/` | Word banks (`fa.json`, `en.json`), independent from code. |
| `data/config/` | Editable game settings (`offline.json`, provisional values). |
| `assets/manifest.json` | Inventory of reusable legacy assets (identified, not copied). |
| `tests/` | Automated tests, including architecture-boundary checks. |
| `docs/` | Architecture, decisions and asset notes. |

Start with [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
