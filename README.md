# Throne of Words

Pair of Six Games Studio. Game creator: F.BLACK.

## Layout
- `index.html` (root): original prototype. **Unchanged**; the APK workflow still builds from it.
- `web/`: new web game (Vite + React + TypeScript). Run `cd web && npm install && npm run dev`.
  - `src/vocabulary/`: language info, types, loader, tests
  - `src/game-logic/`: game rules (not yet specified; see README there)
  - `public/assets/legacy/`: images extracted from the prototype (`IMG/<key>.webp`)
- `vocabulary/`: JSON word banks (`fa.json`, `en.json`) and `legacy/` (original word list from the prototype, kept as is).

## Status
- Phase 1 (foundation): done.
- English semantic audit: done (see `vocabulary/en_SEMANTIC_AUDIT.md`). Persian unchanged (SHA-256 verified in tests).
- Phase 2 (main menu, settings, language selection, responsive layout): done. Tested with jsdom, **not yet on a real phone browser**.
- Turkish and Arabic: pending (no vocabulary, no UI translation); shown as Pending and not selectable.
- Not built yet (rules need owner specification): Online/Offline modes, Daily, Mini Game, Shop, VIP, Profile, Friends, Rewards, Wheel House, Locked Words.

Run tests: `cd web && npm test`. Build: `npm run build`.
