# Central wallet
- The only way to change coins, diamonds or cups is `EconomyService.apply(transaction)`.
- Every transaction has a unique `id`; an id is applied once. Coins and diamonds cannot go negative.
- New features (shop, free coins, daily rewards, rooms) must use `apply` with a stable id, e.g. `free-coins:<day>`.
  A purchase is one transaction: price negative, goods positive.
- `LocalEconomyService` is browser storage only and can be edited by the user. Online play needs a server
  implementation that validates every transaction and never trusts client data.
- Connected today: main menu and wheel counters, Battle screen, Offline entry fee, wheel prizes.
