# Glossary

Domain terms used across Grouch's code, data and docs.

- **Body (`Body`)** — an organization or group that gives awards (e.g. NYFCC, PGA, Cannes). A body owns a tier and one or more award events. Defined in [`data/bodies.yaml`](../data/bodies.yaml); type in `packages/core/src/catalog`.
- **Award event (`AwardEvent`)** — one announcement belonging to a body: its nominations or its winners. Its id is `${bodyId}.${kind}` (e.g. `pga.nominations`, `cca.winners`) and it stores the date, default weight, the category ids it can produce (`cats`) and an `upcoming`/`announced` status. A body's display status ("Upcoming" / "Nominations in" / "Winners in") is derived from its events, not stored.
- **Tier** — a grouping for award bodies, declared at the top of `data/bodies.yaml`: **S** guilds and BAFTA · **A** televised precursors · **B** major critics and honors · **C** festivals and shortlists · **D** regional critics.
- **Result (`Result`)** — one outcome for a film (and optional person) in one category at one event: a `win`, a nomination (`nom`), a `runner`-up, or a `list` mention. Stored in [`data/results/`](../data/results/), grouped by event (`nominations:` / `winners:`) then category.
- **Category (`Category`)** — an award category id, registered in [`data/categories.yaml`](../data/categories.yaml). The 11 base categories are `pic dir act actr sact sactr oscr ascr intl anim doc`. `scr` is the generic screenplay award, routed to `oscr`/`ascr` at runtime via the film's `film.scr` flag (`CatalogService.baseCategory`). `cast` is the SAG ensemble award. The six Globe splits `pic_d pic_mc act_d act_mc actr_d actr_mc` each declare a `base` pointer to their base category.
- **Contender** — a `film|person` pair competing in a category; the person is blank for film-level outcomes (e.g. Best Picture, the SAG ensemble). Person names must match **exactly** across bodies or a contender splits in two — `pnpm validate` warns on near-duplicates.
- **Target (`Target`)** — a show Grouch predicts: Oscars, Golden Globes, BAFTA, Actor Awards (SAG), Critics Choice, DGA, PGA and WGA. Each `TargetCat` specifies how many nomination `slots` it has. Defined in `packages/core/src/prediction/targets.ts`.
- **Fixed field** — a target category that draws its nominees from its configured `fixedFrom` event (e.g. `gg.nominations`) rather than estimating them; every announced nominee has `nomP = 1`.
- **Scenario** — the user's hypothetical What-If results, layered on top of real results. `ScenarioService.effectiveResults()` combines the two without changing the source data.
- **Lock** — a scenario nomination or win for a target event that forces `nomP = 1` or `winP = 1` respectively. In Predictions, fixed fields only accept winner locks.
- **Weight** — how much one event's results contribute to scores. Each event sets a default in `data/bodies.yaml`; the user overrides it per `EventId` in `Settings.weights`.
