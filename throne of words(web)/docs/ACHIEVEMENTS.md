# Achievements

Page: main menu > Achievements. Art: `public/assets/desktop/achievements-bg.webp` (built by `tools/build-achievements-art.py` from `assets/reference/achievements-reference.png`; every changing text is drawn live, fa + en).

## Table (editable)
`data/config/achievements.json`: 8 achievements x 4 tiers (target + coin or diamond reward). `excludeReasonPrefixes` lets the owner leave chosen wallet reasons (for example real purchases) out of the "earned" totals; it is empty now.

## Where each number comes from
| Achievement | Statistic | Real event |
|---|---|---|
| Word Warrior | wins | Offline match finished with the player ahead (`OfflineMatchSession.observe`) |
| Word Master | valid words | each card the player wins with a word the engine accepted |
| Wealthy | coins earned | every positive coin change applied by the central wallet (`LocalEconomyService.onApplied`) |
| Loyal Player | login days | one per calendar day at game start / opening the page; a clock set back adds nothing |
| Tournament Champion | cups earned | every positive cup change in the wallet |
| Diamond Hunter | diamonds earned | every positive diamond change in the wallet |
| Competitor | matches played | every finished Offline match, quitting included |
| Category Expert | categories | different categories of the player's accepted words |

Totals are lifetime and cumulative; spending never lowers them. Coins already in the wallet history when the feature first runs are added once. Online rooms are not built yet: when they exist they must call `AchievementsService.onMatchStep` (or an equivalent) so matches, wins and words count there too, and cups will arrive through the wallet automatically.

## Receiving a reward
Only the player's button press pays: `AchievementsService.claim` -> `economy.apply` with the fixed id `achievement:<id>:<tier>` (paid at most once, even after a reload mid-save). Tiers are received in order; the next tier becomes active at once. State is stored in `tow.achievements.v1`.
