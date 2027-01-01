# Grouch — Productization Spec

Status: agreed Dec 19, 2026. Source app: `~/dev/awards-tracker` (2 commits, no remote).

## 1. Goal

Turn the working `awards-tracker` prototype into **Grouch**, a maintainable app in a new repo that deploys to GitHub Pages. The prototype works. The problem is shape: one 533-line `App.tsx`, data written as code, a model with no tests. Every change is harder than it should be.

This is a **restructure, not a rewrite**. Behavior stays the same except for the deviations listed in §8.

### In scope
- New pnpm workspace repo `grouch` (public, `https://<user>.github.io/grouch/`)
- Domain logic in a pure-TypeScript `core` package, organized as DDD modules exposing injectable service classes
- React app in `apps/web`, split by feature, consuming services via React context
- Data moved from TS to YAML with zod validation
- Golden-snapshot parity tests, invariant tests, CI, Pages deploy
- Rewritten agent docs

### Out of scope (later specs)
- The Claude data-update pipeline (old roadmap step 3)
- New features, model changes, craft categories, backtesting
- URL routing / deep links, custom domain

## 2. Repo layout

```
grouch/
├─ package.json              # workspace root: scripts only
├─ pnpm-workspace.yaml       # packages/*, apps/*
├─ tsconfig.base.json
├─ eslint.config.js
├─ biome.json
├─ vitest.config.ts
├─ .github/workflows/
│  └─ ci.yml                 # every PR + main
├─ data/                     # all season data (see §5)
├─ packages/core/            # @grouch/core: pure TS, no React, no DOM
│  ├─ src/
│  │  ├─ catalog/
│  │  ├─ results/
│  │  ├─ prediction/
│  │  ├─ scenario/
│  │  ├─ settings/
│  │  ├─ calendar/
│  │  ├─ data/               # zod schemas + loader (parseSeasonData)
│  │  ├─ shared/             # branded id helpers, small utils
│  │  ├─ services.ts         # createServices(): the composition root
│  │  └─ index.ts
│  ├─ scripts/validate.ts    # `pnpm validate`
│  └─ test/
│     ├─ golden/*.json
│     └─ *.test.ts
├─ apps/web/                 # @grouch/web: React + Blueprint + Recharts
│  ├─ index.html
│  ├─ vite.config.ts         # wires the season-data plugin (§5.3)
│  ├─ season-data-plugin.ts  # validates data/ and emits virtual:season-data
│  └─ src/
│     ├─ main.tsx
│     ├─ App.tsx             # shell: navbar, tabs, footer only
│     ├─ di/                 # ServicesProvider, useService, state hooks
│     ├─ pages/
│     │  ├─ dashboard/  predictions/  what-if/  bodies/
│     │  └─ films/  festivals/  method/
│     ├─ state/              # tab navigation context
│     ├─ shared/
│     │  ├─ ui/              # MiniBar, Swatch, StatusTag, ContenderTitle
│     │  ├─ charts/          # TierStackBar, ProbBar, ScoreLine, palette
│     │  ├─ brand/           # GrouchMark, GrouchWordmark
│     │  ├─ award-events.ts  # shared event-id helpers
│     │  └─ format.ts        # pct, fmtDate
│     └─ styles/             # theme.css (vars, Blueprint overrides), layout.css
├─ brand/grouch-mark.svg
├─ AGENTS.md  CLAUDE.md  README.md
└─ docs/  SPEC.md  GLOSSARY.md  ROADMAP.md  DATA-PROVENANCE.md
```

Tooling: pnpm, Node 22, TypeScript (current repo version), Vite, Vitest, Biome for general lint/format and ESLint (flat config) for import boundaries. Blueprint v6 and Recharts 3 stay.

## 3. Domain: `packages/core`

### 3.1 Modules

| Module | Owns | Service |
|---|---|---|
| `catalog` | Films, award bodies and their events, tiers, categories, category labels, screenplay routing (`scr` → `oscr`/`ascr` by `film.scr`), Globe category → base category mapping | `CatalogService` |
| `results` | `Result` type, contender identity (`film\|person`), Oscar shortlists, results by event/body/category | `ResultsService` |
| `prediction` | Targets (Oscars, Globes, BAFTA, SAG, CCA, DGA, PGA, WGA) and their categories/slots, scoring, target boosts, cross-category lift, nomination curve, win probabilities, eligibility, `filmTotals` | `PredictionService` |
| `scenario` | What-If: hypothetical results, nomination/win locks, merging with real results | `ScenarioService` (stateful) |
| `settings` | Event weights, nomination value, cross-blend toggle, defaults, versioned persistence and migration | `SettingsService` (stateful) |
| `calendar` | Upcoming events + extra calendar dates, countdowns, relative to an injected clock | `CalendarService` |

Rules:
- Each module's `index.ts` is its **only** public surface. Nothing imports another module's internals.
- `core` has no dependency on React, the DOM or `window`. Anything environmental (storage, clock) comes in through an interface (§3.4).
- Modules depend downward only: `catalog` ← `results` ← `prediction`; `scenario` and `settings` depend on `catalog`/`results`; `calendar` depends on `catalog`. No cycles.

### 3.2 Data types

Data is **plain `readonly` types**, never class instances, so it serializes cleanly to localStorage and snapshots.

IDs are branded:

```ts
type Brand<T, B extends string> = T & { readonly __brand: B };
export type FilmId = Brand<string, "FilmId">;
export type BodyId = Brand<string, "BodyId">;
export type EventId = Brand<string, "EventId">;     // see §3.3
export type CategoryId = Brand<string, "CategoryId">;
export type TargetId = "oscars" | "gg" | "bafta" | "sag" | "cca" | "dga" | "pga" | "wga";
```

Brands are applied in exactly one place: the zod schemas in `packages/core/src/data`. Nothing else casts strings to IDs.

The scoring math (`scoreCategory`, `blended`, `boost`, `eligible`, the logistic-threshold bisection, win normalization) lives as **pure private functions** inside `prediction/`. `PredictionService` composes them. They're unit-testable directly without exporting them from `index.ts` (tests in `packages/core/test/` import from the file path; the ESLint boundary rule only covers `src/`).

### 3.3 Bodies and events

A `Body` owns one or more `AwardEvent`s — its `nominations` and/or `winners` announcements:

```ts
type EventKind = "nominations" | "winners";
type EventStatus = "upcoming" | "announced";

interface AwardEvent {
  readonly id: EventId;          // `${bodyId}.${kind}`, e.g. "pga.nominations"
  readonly body: BodyId;
  readonly kind: EventKind;
  readonly date: string;         // ISO date
  readonly status: EventStatus;
  readonly weight: number;       // default weight; user-overridable in settings
  readonly cats: readonly CategoryId[]; // required, non-empty; may differ per event
  readonly note?: string;        // e.g. "Date TBA"
  readonly calendarLabel?: string; // calendar row text; defaults to eventLabel
}

interface Body {
  readonly id: BodyId;
  readonly name: string;
  readonly short: string;
  readonly tier: Tier;
  readonly kind: "critics" | "industry" | "festival" | "target" | "honors";
  readonly uk?: boolean;
  readonly excludesDocs?: boolean; // documentaries can't compete in feature or acting awards
  readonly note?: string;
  readonly events: readonly AwardEvent[];
}

interface Result {
  readonly event: EventId;       // the announcing event
  readonly cat: CategoryId;
  readonly type: "win" | "nom" | "runner" | "list";
  readonly film: FilmId;
  readonly person?: string;
  readonly note?: string;
}
```

Conventions:
- Bodies that only ever announce winners (NYFCC, festivals, regional critics) have a single `winners` event.
- Bodies with separate nomination and winner announcements have two: e.g. `cca.nominations` (announced) and `cca.winners` (upcoming); likewise `gg`, `spirit`, `london` and the target bodies `sag`, `dga`, `pga`, `wga`, `bafta`, `oscar`.
- `oscars_sl` is its own body (tier C) with one `winners`-kind event. Its tier differs from the Oscars' tier S, and tier belongs to the body.
- **Weights are per event** — `pga.nominations` weighs 6, `pga.winners` 10. `Settings.weights` is keyed by `EventId`.
- Body display status (the "Winners in / Nominations in / Upcoming" tag) is derived: winners event announced → "Winners in"; else nominations event announced → "Nominations in"; else "Upcoming".
- Targets reference events: `nomEvent`, `winEvent`, `fixedFrom: "gg.nominations"`. `own` is a list of **body** ids, which excludes all of a show's events when predicting that show.
- What-If's "pick from nominees" for a winners event reads the same body's nominations event.
- `filmTotals` timelines use `event.date`.

A `LEGACY_EVENT_IDS: Record<string, EventId>` table mapping the prototype's legacy keys to `EventId`s lives in [`packages/core/src/settings/legacy-event-ids.ts`](../packages/core/src/settings/legacy-event-ids.ts) and is exported from the package root; the localStorage migration and the golden comparison both consume it.

### 3.4 Services and dependency injection

Services are **classes with constructor injection**, in the style of Angular services. There's no DI library and no decorators. Wiring is explicit in one composition root: `createServices()` in [`packages/core/src/services.ts`](../packages/core/src/services.ts), which takes a `ServiceDeps` of `{ data: SeasonData, results?, clock, store }` and returns the `Services` record. It constructs `CatalogService` and `ResultsService`, reads the shared persisted record once via `loadSettings`, then builds `SettingsService` and `ScenarioService` with a shared `persist` that writes both services' latest snapshots through `saveSettings` — so a successful write from either preserves the other. If storage is unavailable, changes remain in memory. A completed migration persists immediately. `Clock` (`today(): string`, ISO date) and `KeyValueStore` (`get`/`set`) are the injected environment interfaces, defined in `calendar/` and `shared/` respectively.

**Stateless services** (`CatalogService`, `ResultsService`, `PredictionService`, `CalendarService`) compute from their inputs. `PredictionService` methods take the effective results and settings as arguments (`predict(target, cat, results, settings)`) and memoize internally keyed on those object identities.

**Stateful services** (`SettingsService`, `ScenarioService`) own mutable state and follow the `useSyncExternalStore` contract by extending `Store<S>` in [`packages/core/src/shared/index.ts`](../packages/core/src/shared/index.ts): `subscribe` / `getSnapshot`, and a `setState` that stores the new immutable snapshot (no-op on identical state), calls `persist`, and notifies listeners. Snapshot identity changes exactly when state does. No RxJS.

- `SettingsService`: `setWeight(event, w)`, `resetWeights()`, `setNomValue(v)`, `setSnubValue(v)`, `setCrossBlend(b)`.
- `ScenarioService`: `add(result)`, `remove(index)`, `removeByMatch(result)` (drops every row sharing the result's event, category, type and contender key), `has(result)` (whether a row with the same event, category, type and contender key is in the scenario), `clear()`, and `effectiveResults()`, which returns base results + scenario, memoized per scenario snapshot.

Both persist through `KeyValueStore` under one key (§6).

### 3.5 React side of DI (`apps/web/src/di`)

Services are looked up by **class token**, with no string keys. [`apps/web/src/di/services.ts`](../apps/web/src/di/services.ts) calls `createServices({ data: seasonData, clock: systemClock, store: localStorageStore })` once — `seasonData` comes from `virtual:season-data` — and [`ServicesProvider`](../apps/web/src/di/ServicesProvider.tsx) registers every returned service in a `Map` keyed by its constructor. `useService(PredictionService)` resolves the instance typed as `PredictionService`; it throws a clear error outside the provider or for an unregistered token.

**Rollout status.** The composition root provides catalog, results, settings, scenario, prediction, and calendar services. The Dashboard gets upcoming dates and countdowns through the injected clock; the navbar still shows the dataset's research cutoff. Settings state lives in `SettingsService` behind `useSettings()`; scenario rows and the merged result set live in `ScenarioService` behind `useScenario()`/`useEffectiveResults()`.

State hooks in [`di/use-settings.ts`](../apps/web/src/di/use-settings.ts) and [`di/use-scenario.ts`](../apps/web/src/di/use-scenario.ts) wrap `useSyncExternalStore`: `useSettings()` and `useScenario()` subscribe to each service's `subscribe`/`getSnapshot`, and `useEffectiveResults()` subscribes to `ScenarioService` and reads `scenario.effectiveResults()` as its snapshot.

Components never call `localStorage`, `new Date()` for "today", or construct services themselves. `localStorageStore` (try/catch around every access) and `systemClock` live in `apps/web/src/di`.

## 4. Web app: `apps/web`

- `App.tsx` is the shell only: navbar with wordmark, Blueprint `Tabs`, footer (keep the "independent fan project" line).
- One folder per tab under `pages/`, each exporting one top-level component (`DashboardPage`, `PredictionsPage`, …). Feature-local components and hooks stay in their folder. A feature never imports from another feature; anything shared moves to `shared/`.
- Pages read effective results via `useEffectiveResults()`, scenario rows via `useScenario()`, and scenario actions via `useService(ScenarioService)`. Settings come from `useSettings()`; local UI state (sort, drawer, form fields) stays in each page.
- Prop-drilling of `results` / `settings` / setters from `App` is replaced by `useSettings()`, `useEffectiveResults()` and `useService(...)`.
- `go(tab)` navigation (used by Dashboard and the navbar badge) lives in a small tab context (`state/tab-navigation.tsx`).
- Global styles live in `apps/web/src/styles/theme.css` (CSS vars, Blueprint overrides) and `apps/web/src/styles/layout.css`; feature-specific styles stay with their feature. Check at 400px width.
- Brand guidance in the current `AGENTS.md` (colors, type, chart palette, trademark don'ts) carries over unchanged.

## 5. Data

### 5.1 Files

```
data/
├─ films.yaml
├─ bodies.yaml          # bodies with nested events, tiers, weights, dates, status
├─ categories.yaml      # full award-category registry + labels + person flag + split bases
├─ shortlists.yaml      # Oscar shortlists (intl, doc)
├─ festivals.yaml       # recap blurbs
├─ calendar.yaml        # extra calendar dates
└─ results/<bodyId>.yaml
```

A results file groups by event, then category. Regional-critic tallies are expanded to one entry per body, so each body's file is self-contained:

```yaml
# data/results/gg.yaml
nominations:
  sactr:
    - { type: nom, film: invite, person: Penélope Cruz }
    - { type: nom, film: odyssey, person: Anne Hathaway }
  scr:
    - { type: nom, film: bola }
winners: {}
```

The model constants (`TYPE_VALUE`, boost multipliers, cross-lift percentages, curve parameters) stay in TypeScript in `prediction/`. They're model code, not season data. Targets likewise stay in [`packages/core/src/prediction/targets.ts`](../packages/core/src/prediction/targets.ts).

`films.yaml`, `bodies.yaml`, `categories.yaml`, `shortlists.yaml`, `festivals.yaml`, `calendar.yaml` and `results/<bodyId>.yaml` hold all season data. `bodies.yaml` carries bodies with nested `events` (`${bodyId}.${kind}` ids), and a results file name maps to the body id with `nominations:`/`winners:` sections resolving to that body's events. `pnpm validate` (`packages/core/scripts/validate.ts`) is the canonical check for editors; `apps/web/season-data-plugin.ts` parses the same files at build/dev time and full-reloads on YAML edits (see the plugin docs links in that file). `categories.yaml` is the complete award-category registry, not just the prediction/base categories: it also defines `cast`, the combined `scr` screenplay award, and the six Globe split categories (each with a `base` pointer to its base category). Every event must list the award category ids it can produce in `cats`; festival recaps name their award `body` explicitly when they have one (the noncompetitive `nyff` row leaves it out).

### 5.2 Schema and validation

- Zod schemas in `packages/core/src/data/schema.ts` parse each file and brand IDs.
- `parseSeasonData(files, warn): SeasonData` parses everything, then checks referential integrity. It throws an aggregated error listing every problem with file and path, and reports non-fatal warnings through the `warn` callback.
- Integrity checks (errors): unknown film / body / category id (including a category `base` pointing at an unregistered id and a festival `body` missing from `bodies.yaml`); an event `id` that isn't `toEventId(body.id, kind)` or a duplicated event id or kind within a body; result category not in the event's required `cats`; a `nominations:`/`winners:` section in `results/<bodyId>.yaml` that names a kind the body has no event for; a nonempty festival `topFilm` without a `body`; duplicate results (same event, cat, type, film, person — including against the derived shortlist rows; identical rows under different events are allowed); shortlist film not in `films.yaml`.
- There are no special-case category ids: `cast`, `scr` and the Globe splits `pic_d`/`pic_mc`/`act_d`/`act_mc`/`actr_d`/`actr_mc` are ordinary registry entries. A split category declares `base` (e.g. `pic_d` → `pic`); bodies that award a split list the split id itself in `cats`. The film-dependent `scr`/`oscr`/`ascr` routing stays runtime logic in `CatalogService.baseCategory`.
- `SeasonData.results` order is deterministic but data-file defined: bodies in catalog order, each body's rows in file order grouped by `nominations:`/`winners:` section then category, with every row stamped with the resolved event id. `shortlists.yaml` remains canonical for Oscar shortlists; its rows are derived into `results` at the `oscars_sl.winners` position.
- Warnings (printed, not fatal): person names within edit distance ≤ 2 of each other for the same film (e.g. "Inde Navarrette" vs "Inde Navarete").
- `pnpm validate` runs `packages/core/scripts/validate.ts`, which reads `data/` from disk (or an optional fixture directory argument) and calls `parseSeasonData`. It exits non-zero on errors.

### 5.3 Loading

The `seasonDataPlugin` in [`apps/web/season-data-plugin.ts`](../apps/web/season-data-plugin.ts), wired into `apps/web/vite.config.ts`, exposes `virtual:season-data`. At build/dev time it reads `data/**/*.yaml`, runs `parseSeasonData`, and emits the validated result as a JSON module. So:
- The browser bundle contains no YAML parser or zod.
- Invalid data fails `vite build` and shows an error overlay in `vite dev`.
- Editing a YAML file hot-reloads.

## 6. Persistence

- `createServices` reads and writes `grouch-v1` through the injected `KeyValueStore`. The shape is `{ version: 1, weights, nomValue, snubValue, crossBlend, scenario }`. `weights` is keyed by `EventId`, and scenario results use `event`.
- If `grouch-v1` is missing and `awards-tracker-v1` exists, migrate it once: map legacy weight keys and scenario `body` fields through `LEGACY_EVENT_IDS`, drop entries that don't map, and write `grouch-v1` immediately. Canonical weight keys take precedence over aliases. The old key is left in place.
- Corrupt or unversioned data falls back to defaults without retrying migration. An unsupported numeric version also falls back to defaults but is left untouched by writes.
- `SettingsService` and `ScenarioService` persist through one shared record: the record is read once at composition, and every write carries the latest snapshots of both, so saving either preserves the other.

## 7. Testing

### 7.1 Golden snapshots (parity)

Captured **before any logic moved**, from the prototype engine.

- The frozen files in `packages/core/test/golden/*.json` were captured from the prototype engine and are now compared against `PredictionService`:
  - `predict()` for each category of the four frozen targets (Oscars, Globes, BAFTA and SAG), sorted by key, under these settings: (a) defaults; (b) `nomValue: 0.5`; (c) `crossBlend: false`; (d) defaults plus a scenario with a nomination lock, a winner lock, and a full slate of locked noms in one category.
  - `filmTotals()` under (a) and (b).
- Numbers are rounded to 1e-9 to absorb float-order noise.
- The comparison maps legacy keys in `sources` through `LEGACY_EVENT_IDS`. Contender keys, scores, `nomP`, `winP`, `locked`, `fixed` must match exactly (after rounding). Each contender's `sources` compare unordered: source order is not semantic.
- Goldens are never regenerated in this project. A golden diff means a parity bug.

### 7.2 Invariants (Vitest, `core`)

For every target × category under default settings and under scenario (d):
- `Σ winP = 1` (±1e-9) whenever there are any candidates
- For non-fixed, non-full, oversubscribed fields, the raw logistic curve sums to the open slots (±1e-3). The 0.99 cap can reduce the published sum by at most 0.01 per capped contender; undersubscribed fields use the 0.97-capped fallback (`prediction/model.ts`). The frozen snapshots retain both behaviors.
- Fixed categories: every `nomP = 1`, and the candidate set equals the fixed field
- A locked nominee has `nomP = 1`; a locked winner has `winP = 1` and everyone else `0`
- Eligibility: Oscar intl/doc candidates are all on the shortlist; SAG cast excludes docs and animation; bodies flagged `excludesDocs` (SAG, DGA) have no documentary contenders outside Documentary

### 7.3 Other tests
- `parseSeasonData` accepts the real `data/` and rejects fixtures for each integrity error.
- Settings/scenario persistence and legacy migration, with a fake store.
- `CalendarService` with a fixed clock.
- One web smoke test (Vitest + jsdom + Testing Library): render `<App>` with real data and an in-memory store, assert every tab renders without throwing.

## 8. Allowed deviations from the prototype

Only these. Anything else that changes visible behavior is a bug.

1. **Today's date** comes from the system clock instead of the hardcoded `2026-12-19`. Affects countdowns and which events count as upcoming.
2. **localStorage key** is `grouch-v1`, with one-time migration from `awards-tracker-v1` (§6).
3. **Formatting**: Biome reformats all code.
4. **Derived event labels**: Bodies-tab and What-If rows for events are labeled from body name + event kind (e.g. "Producers Guild — winners"), which may differ slightly from the prototype's hand-written pseudo-body names ("Producers Guild — winner"). Short labels follow the existing `(N)` / `(W)` pattern.

## 9. CI and deploy

[`ci.yml`](../.github/workflows/ci.yml) runs on every PR and on push to `main`:
1. `pnpm install --frozen-lockfile` (via `pnpm/action-setup`, Node 22, pnpm cache)
2. `pnpm validate`
3. `pnpm typecheck` (all packages)
4. `pnpm lint`, including import boundaries:
   - an ESLint `no-restricted-imports` rule inside `core` forbids importing another module's files except its `index.ts` (tests exempt)
   - ESLint forbids `react`, `react-dom` and `@blueprintjs/*` imports in `core`
5. `pnpm format:check` (Biome)
6. `pnpm test` (Vitest, all packages)
7. `pnpm build` (Vite's default base path is `/`)

On a push to `main`, CI uploads `apps/web/dist` after all checks pass, and the deploy job publishes that same artifact to [grouchawards.com](https://grouchawards.com). Pull requests only run the checks and build. The `github-pages` environment gets deployment permissions only in the deploy job.

In the repository's **Settings → Pages**, use **GitHub Actions** as the source and set `grouchawards.com` as the custom domain. GitHub ignores artifact `CNAME` files for custom workflows. Verify the domain on the GitHub account before directing DNS to Pages, then enable **Enforce HTTPS** once the certificate is ready. See GitHub's [custom domain setup](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) and [verification instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages).

If the deployment fails, check the CI run in Actions. If its artifact has expired, rerun all jobs to rebuild it. To roll back a bad release, revert the offending change on `main` so CI builds and deploys the prior behavior.

Root scripts: `dev`, `build`, `preview`, `typecheck`, `lint`, `format`, `format:check`, `test`, `validate`.

## 10. Delivery

The restructure was tracked in these issues:

- [#1](https://github.com/carsnwd/grouch/issues/1) workspace scaffold and the prototype ported as-is into `apps/web`
- [#3](https://github.com/carsnwd/grouch/issues/3) golden snapshots captured from the prototype engine
- [#4](https://github.com/carsnwd/grouch/issues/4)–[#6](https://github.com/carsnwd/grouch/issues/6) stateless `core` services adopted tab by tab (catalog, results, prediction, calendar)
- [#7](https://github.com/carsnwd/grouch/issues/7)–[#9](https://github.com/carsnwd/grouch/issues/9) the YAML data pipeline, `pnpm validate`, and the Body + events remodel (§3.3)
- [#10](https://github.com/carsnwd/grouch/issues/10)–[#11](https://github.com/carsnwd/grouch/issues/11) stateful `SettingsService` and `ScenarioService` with `grouch-v1` persistence and legacy migration, the app shell, and the UI smoke test
- [#12](https://github.com/carsnwd/grouch/issues/12) these docs

Everything remaining — the data-update pipeline, the fitted model — is tracked in [`docs/ROADMAP.md`](ROADMAP.md) and the [issue list](https://github.com/carsnwd/grouch/issues).

## 11. Glossary

The domain glossary lives in [`docs/GLOSSARY.md`](GLOSSARY.md).
