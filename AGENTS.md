# Grouch agent guide

Grouch is a static awards-season tracker and predictor. Use Node 22 and pnpm.

## Run and check

`pnpm install` then `pnpm dev`. Run `pnpm test` for core tests and the web smoke test, and `pnpm build` for the static site. See the [README](README.md#getting-started) for the complete command list.

## Before starting an issue

- Check that every issue in its "Blocked by" list is merged. Don't start blocked work.
- Branch from the latest `main` in your own worktree (`.worktrees/<issue>-<slug>`, branch `feature/<issue>-<slug>`). If `main` moves while you work, rebase before opening the PR.
- Avoid running parallel work that edits the same files, such as two branches both changing `PredictionsPage`.

## Before opening a PR

Every item must be true. Reviews have caught each of these failing:

1. **Everything is committed.** `git status` is clean and nothing is untracked. Check that a fresh checkout builds: new files that are imported but never committed break CI.
2. **All checks pass locally:**

   ```bash
   pnpm validate && pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build
   ```

   `format:check` covers Markdown too, so run `pnpm format` after editing docs or tables.
3. **Golden snapshots are untouched** (`packages/core/test/golden/`). Change how they're compared if you must, never the files themselves.
4. **UI changes have screenshots** at desktop width and 400px, saved to `.worktrees/<branch>-artifacts/` and attached to the PR. Include every state the issue names, such as menu open and closed.
5. **The commit or PR description says what changed, why, and how you verified it.** Include the issue's acceptance criteria as a checklist, and call out anything that behaves differently from before.
6. **Scope matches the issue.** Unrelated fixes go in their own commit or PR.

## Module map

- `packages/core/src/`: `catalog` owns films, bodies, events and categories; `results` owns result queries and contender identity; `prediction` owns targets and scoring; `calendar` owns upcoming dates. `settings` owns model settings, `scenario` owns What-If, and `data` validates season inputs.
- `apps/web/src/`: `App.tsx` is the shell; `pages/` contains the seven tab features, `di/` wires React to core, and `shared/` holds common presentation. Features do not import other features.

## Services

- Inject dependencies through constructors and wire them once in `createServices()` in `packages/core/src/services.ts`. Inject the clock and storage; keep core free of browser APIs and React. Import core modules through their public index, not each other's internals.
- React resolves services by class with `useService(Class)` under `ServicesProvider`. Components do not construct services or access storage directly.
- `CatalogService`, `ResultsService`, `PredictionService` and `CalendarService` are stateless: results come from inputs, not mutable user state. `SettingsService` and `ScenarioService` own state, expose immutable snapshots via the `Store` contract, and share the versioned `grouch-v1` persistence record. Use `useSettings()`, `useScenario()` and `useEffectiveResults()` for reactive reads.

## Edit season data

Edit YAML in `data/`, grouped by body and event. Follow the [data editing steps](README.md#updating-season-data), run `pnpm validate`, and include source URLs with data changes. Use the [spec](docs/SPEC.md) for architecture and invariants, the [glossary](docs/GLOSSARY.md) for domain names, and [data provenance](docs/DATA-PROVENANCE.md) for coverage and known gaps.

Never edit the frozen YAML in `packages/core/test/golden/data/` or the golden JSON snapshots beside it. Season updates belong only in the top-level `data/` directory.

## Brand & theme

- **Name:** Grouch. The wordmark is "gr●uch", with the gold frowning film-reel mark replacing the "o". `apps/web/src/shared/brand/index.tsx` has `GrouchMark` and `GrouchWordmark`, and `brand/grouch-mark.svg` has the SVG mark.
- **Colors:** navy ground `#10161f`, panels `#18212c` / `#141c26`, lines `#2b3646`, cream ink `#f3ecd8`, muted `#a9a294`, gold accent `#e3b53a`. Defined as CSS vars in `apps/web/src/styles/theme.css`, which overrides Blueprint's dark theme. Blueprint "primary" intent is re-skinned to gold.
- **Type:** Outfit (headings, wordmark, figures) and Inter (body), from Google Fonts in `apps/web/index.html`.
- **Charts:** single-series marks (win %, score line) are gold. The tier stack keeps its validated categorical palette, so don't recolor it ad hoc.
- **Don't** use green fur, trash cans or statuette silhouettes in any brand work. "Oscar the Grouch" is a Sesame Workshop character, and "Oscar" and the statuette are Academy trademarks. The footer calls Grouch an independent fan project; keep that.
