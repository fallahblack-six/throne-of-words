# English vocabulary: semantic audit

Source: `vocabulary/legacy/en_FINAL_original_unaudited.json` (kept untouched). Script: `tools/en_semantic_audit.py`.
No entry was deleted; problem entries got a status + note. The game accepts only `curated_candidate`, `reassigned`, `needs_subcategory_review`.

| Status | Count | Meaning |
|---|---|---|
| curated_candidate | 1085 | unchanged |
| reassigned | 2 | supernova, pulsar moved to SPACE.STARS_CONSTELLATIONS |
| needs_subcategory_review | 12 | valid in the main category, no fitting subcategory (garlic, onion, mushroom, potato, chicken, fish, corn, pumpkin, beef, pilot) |
| rejected_wrong_subcategory | 33 | e.g. lion in AQUATIC (valid in WILD), stomach in EXTERNAL |
| rejected_wrong_category | 9 | robot, school, bus, factory, warehouse, soccer, basketball, tennis, water |
| rejected_fragment | 149 | parts of multi-word items split into single tokens (hot, dog, sea, tree, komodo, dragon...) |

Valid memberships: 1099 of 1290 (1021 unique words).

## Root cause
The original bank split many multi-word names into separate words ("hot dog" became "hot" and "dog").
`en_phrase_restoration_proposals.json` lists 100+ full phrases that could be restored. **Proposed only, not applied.**

## Kept but borderline (not changed)
- worm, snail, slug in INSECTS_ARTHROPODS (not true arthropods; no better subcategory exists)
- penguin, otter in AQUATIC; camel, buffalo; pancake in DESSERT; cemetery in RELIGIOUS; blood in INTERNAL
- PLACE.COUNTRIES_REGIONS contains mostly generic terms (country, nation, region...) and only 4 named places (iran, turkey, asia, europe): needs expansion.

## Remaining dual memberships
All remaining same-category duplicates (duck in BIRDS and DOMESTIC, church in BUILDINGS and RELIGIOUS, ...) are genuine.
