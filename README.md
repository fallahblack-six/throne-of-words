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
Phase 1 (foundation): done. Build and 6 vocabulary tests pass. Not yet tested in a browser.
