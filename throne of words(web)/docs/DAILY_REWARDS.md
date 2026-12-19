# Daily Rewards

Final owner-approved table (`data/config/daily-rewards.json`, parsed by `src/shared/dailyrewards/config.ts`):

| Day | Reward |
|-----|--------|
| 1 | 50 coins |
| 2 | 1 diamond |
| 3 | 75 coins |
| 4 | 1 diamond |
| 5 | 100 coins |
| 6 | 2 diamonds |
| 7 | 150 coins + 3 diamonds |

- One reward per local calendar day, in order Day 1 to Day 7. Coins and diamonds of a day go to the central wallet in ONE transaction (`daily-reward:<week>:<day>`), so a repeat or an interrupted claim never pays twice.
- Progress and the day of the last claim are saved in the browser (`tow.dailyrewards.v1`), so a reload keeps them.
- Page: `src/client/ui/daily-rewards-screen.ts` on the approved art (`assets/reference/daily-rewards-reference.png`). Art and icons are rebuilt with `tools/build-daily-rewards-art.py` and `tools/clean-art.py` (`ONLY=dailyRewards`).
- Not specified by the owner, so kept simple and easy to change in `service.ts`: after Day 7 the next day starts a new week at Day 1; a missed day does not reset the week.
