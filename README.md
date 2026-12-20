<p align="center">
  <img src="brand/grouch-mark.svg" alt="Grouch logo: a gold film reel with a frown" width="120" />
</p>

<h1 align="center">Grouch</h1>

<p align="center">
  An awards-season tracker and predictor for the 2026–27 film season.<br />
  It follows festival, critics and guild results, weights them, and predicts nominees and winners for the
  <b>Oscars</b>, <b>Golden Globes</b>, <b>BAFTA</b>, the <b>Actor Awards (SAG)</b>, <b>Critics Choice</b> and the <b>DGA</b>, <b>PGA</b> and <b>WGA</b> guilds.
</p>

<p align="center">
  <a href="https://github.com/carsnwd/grouch/actions/workflows/ci.yml"><img src="https://github.com/carsnwd/grouch/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
</p>

---

Grouch is a fully static site, deployed to GitHub Pages, with no backend. The live site goes up at **https://carsnwd.github.io/grouch/** once [#2](https://github.com/carsnwd/grouch/issues/2) lands.

> **Grouch is an independent fan project.** It isn't affiliated with the Academy of Motion Picture Arts and Sciences, the HFPA/Golden Globes, BAFTA, SAG-AFTRA or any guild. Predictions are **heuristic estimates** from weighted precursor results, not a trained model (yet; see [Roadmap](#roadmap)).

## Contents

- [What's in the app](#whats-in-the-app)
- [How predictions work](#how-predictions-work)
- [Roadmap](#roadmap)
- [Tech stack](#tech-stack)
- [Project layout](#project-layout)
- [Getting started](#getting-started)
- [Updating season data](#updating-season-data)
- [Contributing](#contributing)

## What's in the app

| Tab              | What it does                                                                                                                                                                                                                                                                              |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard**    | The season at a glance: the films leading on weighted score (broken down by tier of award body), the current Oscar frontrunner in every category, and a countdown to upcoming announcements.                                                                                              |
| **Predictions**  | Nomination and win probabilities for every category of each target show. Shows how each contender's odds move under your What-If scenario, and which bodies drive their score. Lock a contender as a nominee or winner straight from the table; announced fields allow winner locks only. |
| **What-If**      | Simulate results that haven't been announced, e.g. "PGA goes to _The Odyssey_", and watch every prediction recalculate. Lists the biggest movers in each Oscar category.                                                                                                                  |
| **Award Bodies** | Every festival, critics group, guild and televised show being tracked, with its tier, date and status (upcoming / nominations in / winners in), and a slider to change how much it counts. Click a body to see all its results.                                                           |
| **Films**        | Every film's wins, nominations and weighted score, its score over the season, and where that score comes from.                                                                                                                                                                            |
| **Festivals**    | Recaps of Sundance, Berlin, Cannes, Venice, TIFF and NYFF/Telluride, with each prize-winner's path through the season since.                                                                                                                                                              |
| **Method**       | How the model works, plus the controls for the nomination value and cross-category lift.                                                                                                                                                                                                  |

On screens up to 860px wide, use the navbar's hamburger to switch tabs. The simulated-results tag still opens What-If directly.

Your weight changes and What-If scenario are saved in your browser (`localStorage`). Nothing is sent anywhere.

## How predictions work

The full write-up is in the app's **Method** tab. In short:

1. **Score.** Each result adds `body weight × result value`: a win counts 1, runner-up 0.5, a list mention 0.4, and a nomination 0.35 (adjustable). Bodies are tiered: **S** guilds and BAFTA · **A** televised precursors · **B** major critics and honors · **C** festivals and shortlists · **D** regional critics.
2. **Target boosts.** For BAFTA, UK bodies count ×1.6 and British films ×1.25. Festivals count less for SAG and the Globes. A show's own results are excluded when predicting that show.
3. **Cross-category lift.** A film's strength in Director, acting and Screenplay lifts its Best Picture score, and its Picture strength lifts Director.
4. **Nominations.** A logistic curve whose threshold is solved so that the expected number of nominees equals the open slots. Already-announced fields (e.g. the Globes) are used as-is, and What-If locks force a nomination.
5. **Winners.** Proportional to nomination probability × `exp((score − leader) / τ)`, then normalized.
6. **Eligibility.** Oscar International and Documentary are limited to the December shortlists, and the SAG ensemble excludes documentaries and animation.

## Roadmap

Work is tracked in [GitHub issues](https://github.com/carsnwd/grouch/issues). Each issue is one PR.

### Now: restructuring the codebase

The app started as a single-file prototype. It's being turned into a maintainable app without changing its behavior. Golden snapshot tests check that every prediction stays the same.

- ✅ Workspace, CI, golden snapshots, domain services in `core`, real clock, and all season data moved to validated YAML (#1, #3–#8)
- [#2](https://github.com/carsnwd/grouch/issues/2) Deploy to GitHub Pages
- [#9](https://github.com/carsnwd/grouch/issues/9) Model each award body as a set of **events** (nominations, winners) instead of separate placeholder bodies
- [#10](https://github.com/carsnwd/grouch/issues/10) Settings service with versioned persistence
- [#11](https://github.com/carsnwd/grouch/issues/11) Scenario (What-If) service, a thin app shell, and a UI smoke test
- [#12](https://github.com/carsnwd/grouch/issues/12) Docs rewrite (agent guide, glossary, roadmap, data provenance)

### Next: app improvements

- [#13](https://github.com/carsnwd/grouch/issues/13) Lock buttons show their state, and clicking again unlocks
- [#14](https://github.com/carsnwd/grouch/issues/14) Remove the Dashboard stats row
- [#15](https://github.com/carsnwd/grouch/issues/15) More prediction targets: **Critics Choice, DGA, PGA, WGA**
- [#23](https://github.com/carsnwd/grouch/issues/23) Standardize film IDs as `title-year`

### Then: a fitted statistical model

Replace the hand-set weights with weights **fitted on past seasons**, and keep today's model available as **Manual**. Fitting runs offline, and the browser only uses the fitted numbers. A model change ships only if it beats Manual in a forward-chained backtest, which trains only on past seasons, the way a real forecast would.

- [#16](https://github.com/carsnwd/grouch/issues/16) Tracer: Best Picture end to end (2017–2026 history, conditional logit, backtest, a Fitted/Manual toggle)
- [#17](https://github.com/carsnwd/grouch/issues/17) Widen to all 11 Oscar categories
- [#18](https://github.com/carsnwd/grouch/issues/18) Fitted nomination model
- [#19](https://github.com/carsnwd/grouch/issues/19) Fit the other shows (Globes, BAFTA, SAG, CCA, DGA, PGA, WGA)
- [#20](https://github.com/carsnwd/grouch/issues/20) Model Report tab: backtest metrics, calibration, biggest misses
- [#21](https://github.com/carsnwd/grouch/issues/21) Confidence indicator: how much of the season's evidence is in, and probabilities that soften when it's thin
- [#22](https://github.com/carsnwd/grouch/issues/22) "Why" panel: per-contender breakdown of what drives the number

### Later (parked)

Ideas being considered but not scheduled ([details](https://github.com/carsnwd/grouch/issues/12#issuecomment-7877003751)): correcting for critics groups that tend to vote alike, treating guild snubs as evidence, uncertainty intervals, a Monte Carlo season simulator that ranks upcoming events by how much they'd change the odds, simulating Best Picture's ranked-choice ballot, pundit and prediction-market context, giving recent seasons more weight than old ones, and confidence calibrated against past seasons.

## Tech stack

| Area            | Choice                                                                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Language        | TypeScript (strict)                                                                                                                        |
| UI              | React 18, [Blueprint.js](https://blueprintjs.com/) v6 (dark theme, re-skinned navy/cream/gold), [Recharts](https://recharts.org/) 3        |
| Build           | Vite 8, pnpm workspaces, Node 22                                                                                                           |
| Domain logic    | `@grouch/core`: pure TypeScript service classes with constructor injection, no React or DOM                                                |
| Data            | YAML files validated with [zod](https://zod.dev/) at build time, served to the browser as plain JSON (no YAML parser or zod in the bundle) |
| Testing         | Vitest: golden snapshot tests, model invariant tests, data validation fixtures, a UI smoke test                                            |
| Lint and format | Biome (lint and format) and ESLint (module-boundary rules)                                                                                 |
| CI and hosting  | GitHub Actions and GitHub Pages                                                                                                            |

## Project layout

```
grouch/
├─ apps/web/                 # React app (@grouch/web)
│  ├─ src/pages/             # one folder per tab
│  ├─ src/shared/            # UI pieces, charts, brand, formatters
│  ├─ src/di/                # ServicesProvider, useService(Class), system clock
│  └─ season-data-plugin.ts  # Vite plugin: validates data/ and serves it as virtual:season-data
├─ packages/core/            # domain logic (@grouch/core)
│  ├─ src/catalog/           # films, award bodies, tiers, categories
│  ├─ src/results/           # results, contender identity, Oscar shortlists
│  ├─ src/prediction/        # targets, scoring, nomination curve, win probabilities
│  ├─ src/calendar/          # upcoming dates and countdowns (injected clock)
│  ├─ src/data/              # zod schemas and the season-data parser
│  ├─ scripts/               # pnpm validate
│  └─ test/                  # golden snapshots, invariants, validation tests
├─ data/                     # all season data (YAML)
│  └─ results/<body>.yaml    # one file per award body
├─ brand/                    # logo
└─ docs/SPEC.md              # architecture spec
```

The web app talks to `core` only through services, looked up by class:

```tsx
const prediction = useService(PredictionService);
```

## Getting started

Requires **Node 22** and **pnpm**.

```bash
pnpm install
pnpm dev          # local dev server
```

| Script                              | What it does                                                             |
| ----------------------------------- | ------------------------------------------------------------------------ |
| `pnpm dev`                          | Start the Vite dev server (YAML edits reload automatically)              |
| `pnpm build`                        | Production build to `apps/web/dist` (set `BASE_PATH=/grouch/` for Pages) |
| `pnpm preview`                      | Serve the production build locally                                       |
| `pnpm test`                         | Run all Vitest suites                                                    |
| `pnpm validate`                     | Validate everything in `data/`                                           |
| `pnpm typecheck`                    | Type-check every package                                                 |
| `pnpm lint`                         | Biome lint plus ESLint boundary rules                                    |
| `pnpm format` / `pnpm format:check` | Format with Biome / check formatting                                     |

## Updating season data

All season data lives in [`data/`](data/) as YAML: films, award bodies, categories, Oscar shortlists, festival recaps, extra calendar dates, and one results file per body in [`data/results/`](data/results/).

To record new results:

1. Add the film to `data/films.yaml` if it's new.
2. Add the results under the right body's file in `data/results/`, grouped by `nominations:` / `winners:` and category:

   ```yaml
   winners:
     pic:
       - { type: win, film: odyssey }
     act:
       - { type: win, film: whn, person: John Malkovich }
   ```
3. Update the body's `status` in `data/bodies.yaml`.
4. Run `pnpm validate`. It names the file and entry for every problem: unknown IDs, duplicate results, categories a body doesn't award. It also **warns** about likely misspellings of a person's name.

Person names must match **exactly** across bodies, or a contender splits in two. Known gaps and sources are tracked in the docs (coming in [#12](https://github.com/carsnwd/grouch/issues/12)).

## Contributing

Contributions are welcome. A few rules keep the project healthy:

### Workflow

- **Start from an issue.** Each PR implements one issue. If there isn't one, open one first. Issues labeled `afk` are ready to pick up, and `hitl` means a human step or review is needed.
- **Branch names:** `feature/<issue-number>-<short-slug>`, e.g. `feature/13-lock-toggles`.
- **Commits:** an imperative summary with a scope, e.g. `feat(core): add calendar service`, `fix(css): …`, `refactor(web): …`. Include a short body saying _why_, and reference the issue (`Refs #13`).
- **PR descriptions** say what changed, how you verified it, and include screenshots for any UI change (desktop **and** 400px wide).
- **Keep PRs reviewable.** Split anything that grows past a few hundred changed lines (data moves excepted).

### Before you open a PR

All of these must pass. CI runs the same checks:

```bash
pnpm validate && pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build
```

### Ground rules

- **Never regenerate the golden snapshots** (`packages/core/test/golden/`). They lock in the model's behavior. If a golden test fails, your change altered predictions. Fix it, or make the model change deliberately in its own PR with an explanation.
- **Business logic goes in `core`, not in components.** Pages render and format, and anything about awards (which results count, what's upcoming, what changed) lives in a `core` service with a unit test.
- **`core` stays pure.** No React, no DOM, no `window`, no Node APIs in `packages/core/src`. Environmental things (clock, storage) come in through interfaces. ESLint and the type-checker enforce this.
- **Import modules through their public index.** Don't reach into another module's internals.
- **Services are classes with constructor injection,** wired in `createServices()` and looked up in React with `useService(Class)`. No DI library, no decorators.
- **Model changes need evidence.** Once the fitted model lands, any model change must not worsen forward-chained log loss in `pnpm backtest`.
- **Mobile matters.** Check every UI change at 400px.
- **Data is facts, with sources.** Record results, not copied article text. Don't add scrapers for live sites.
- **No secrets in the repo.** Ever.

For the architecture in depth, see [`docs/SPEC.md`](docs/SPEC.md).
