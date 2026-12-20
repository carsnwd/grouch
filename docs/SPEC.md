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
- The single-file build (`build:single`, `vite-plugin-singlefile`) is **removed**

## 2. Repo layout

```
grouch/
├─ package.json              # workspace root: scripts only
├─ pnpm-workspace.yaml       # packages/*, apps/*
├─ tsconfig.base.json
├─ eslint.config.js
├─ .prettierrc
├─ .github/workflows/
│  ├─ ci.yml                 # every PR + main
│  └─ deploy.yml             # main only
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
│  ├─ vite.config.ts         # includes the season-data plugin (§5.3)
│  └─ src/
│     ├─ main.tsx
│     ├─ App.tsx             # shell: navbar, tabs, footer only
│     ├─ di/                 # ServicesProvider, useService, state hooks
│     ├─ pages/
│     │  ├─ dashboard/  predictions/  what-if/  bodies/
│     │  └─ films/  festivals/  method/
│     ├─ state/              # shared app state during the migration
│     ├─ shared/
│     │  ├─ ui/              # MiniBar, Swatch, StatusTag, ContenderTitle
│     │  ├─ charts/          # TierStackBar, ProbBar, ScoreLine, palette
│     │  ├─ brand/           # GrouchMark, GrouchWordmark
│     │  └─ format.ts        # pct, fmtDate
│     └─ styles/             # styles.css split per concern, theme vars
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

Brands are applied in exactly one place: the zod schemas in `core/src/data`. Nothing else casts strings to IDs.

The scoring math (`scoreCategory`, `blended`, `boost`, `eligible`, the logistic-threshold bisection, win normalization) lives as **pure private functions** inside `prediction/`. `PredictionService` composes them. They're unit-testable directly without exporting them from `index.ts` (tests import from the file path; the ESLint boundary rule excludes `*.test.ts`).

### 3.3 Body + events remodel

Before the remodel, an upcoming announcement was a fake body with a suffix (`pga_n`, `pga_w`, `cca_w`, `oscar_w`), and `App.tsx` kept a `NOMSRC` map to link `cca_w` back to `cca`. The remodel merged each pair into a real `Body` with nested `AwardEvent`s:

```ts
type EventKind = "nominations" | "winners";
type EventStatus = "upcoming" | "announced";

interface AwardEvent {
  readonly id: EventId;          // `${bodyId}.${kind}`, e.g. "pga.nominations"
  readonly body: BodyId;
  readonly kind: EventKind;
  readonly date: string;         // ISO date
  readonly status: EventStatus;
  readonly weight: number;       // default weight; was per pseudo-body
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
  readonly note?: string;
  readonly events: readonly AwardEvent[];
}

interface Result {
  readonly event: EventId;       // replaces `body`
  readonly cat: CategoryId;
  readonly type: "win" | "nom" | "runner" | "list";
  readonly film: FilmId;
  readonly person?: string;
  readonly note?: string;
}
```

Mapping rules:
- A body that only ever announced winners (NYFCC, festivals, regional critics) got one `winners` event.
- `cca` + `cca_w` → body `cca` with `cca.nominations` (announced) and `cca.winners` (upcoming). Same for `gg`/`gg_w`, `spirit`/`spirit_w`, `london`/`london_w`.
- `sag_n`/`sag_w`, `dga_n`/`dga_w`, `pga_n`/`pga_w`, `wga_n`/`wga_w`, `bafta_n`/`bafta_w`, `oscar_n`/`oscar_w` → one body each with two upcoming events.
- `oscars_sl` remained its **own body** (tier C) with one `winners`-kind event. Its tier differs from the Oscars' tier S, and tier belongs to the body.
- **Weights are per event**, because the prototype weights `pga_n` (6) and `pga_w` (10) differently. `Settings.weights` is keyed by `EventId`.
- Body display status (the "Winners in / Nominations in / Upcoming" tag) is derived: winners event announced → "Winners in"; else nominations event announced → "Nominations in"; else "Upcoming".
- Targets reference events: `nomEvent`, `winEvent`, `fixedFrom: "gg.nominations"`. `own` becomes a list of **body** ids, which excludes all of a show's events when predicting that show.
- What-If's "pick from nominees" for a winners event reads the same body's nominations event. `NOMSRC` was deleted.
- `filmTotals` timelines use `event.date`.

A `LEGACY_EVENT_IDS: Record<string, EventId>` table (`pga_n` → `pga.nominations`, `nyfcc` → `nyfcc.winners`, …) lives in `settings/legacy-event-ids.ts` and is exported from the package root; the localStorage migration and the golden comparison both consume it.

### 3.4 Services and dependency injection

Services are **classes with constructor injection**, in the style of Angular services. There's no DI library and no decorators. Wiring is explicit in one composition root.

```ts
// core/src/services.ts
export interface Clock { today(): string }                 // ISO date
export interface KeyValueStore { get(key: string): string | null; set(key: string, value: string): void }

export interface ServiceDeps { data: SeasonData; clock: Clock; store: KeyValueStore }

export function createServices({ data, clock, store }: ServiceDeps) {
  const catalog = new CatalogService(data);
  const results = new ResultsService(data, catalog);
  const loaded = loadSettings(catalog, results, store);           // one read of the shared record
  const persist = () => {
    if (loaded.canWrite)
      saveSettings(store, settings.getSnapshot(), scenario.getSnapshot());
  };
  const settings = new SettingsService(catalog, loaded.settings, persist);
  const scenario = new ScenarioService(results, loaded.scenario, persist);
  if (loaded.migrated) persist();
  const prediction = new PredictionService(catalog, results);
  const calendar = new CalendarService(catalog, data.calendarExtras, clock);
  return { catalog, results, settings, scenario, prediction, calendar };
}
export type Services = ReturnType<typeof createServices>;
```

**Stateless services** (`CatalogService`, `ResultsService`, `PredictionService`, `CalendarService`) compute from their inputs. `PredictionService` methods take the effective results and settings as arguments (`predict(target, cat, results, settings)`) and memoize internally keyed on those object identities.

**Stateful services** (`SettingsService`, `ScenarioService`) own mutable state and follow the `useSyncExternalStore` contract:

```ts
abstract class Store<S> {
  protected state: S;
  private listeners = new Set<() => void>();
  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => this.listeners.delete(fn); };
  getSnapshot = (): S => this.state;
  protected setState(next: S) { this.state = next; this.persist(next); this.listeners.forEach((l) => l()); }
  protected abstract persist(s: S): void;
}
```

State is replaced immutably on every change, so snapshot identity changes exactly when state does. No RxJS.

- `SettingsService`: `setWeight(event, w)`, `resetWeights()`, `setNomValue(v)`, `setCrossBlend(b)`.
- `ScenarioService`: `add(result)`, `remove(index)`, `removeByMatch(result)` (drops every row sharing the result's event, category, type and contender key), `has(result)` (whether a row with the same event, category, type and contender key is in the scenario), `clear()`, and `effectiveResults()`, which returns base results + scenario, memoized per scenario snapshot.

Both persist through `KeyValueStore` under one key (§6).

### 3.5 React side of DI (`apps/web/src/di`)

Services are looked up by **class token**, with no string keys:

```tsx
<ServicesProvider services={createServices({ data, clock: systemClock, store: localStorageStore })}>
  <App />
</ServicesProvider>

const prediction = useService(PredictionService);   // typed as PredictionService
```

`useService<T>(token: abstract new (...args: never[]) => T): T` resolves against a `Map` built from the `Services` object by constructor. It throws a clear error if the token isn't registered.

**Rollout status.** The composition root provides catalog, results, settings, scenario, prediction, and calendar services. The Dashboard gets upcoming dates and countdowns through the injected clock; the navbar still shows the dataset's research cutoff. Settings state lives in `SettingsService` behind `useSettings()`; scenario rows and the merged result set live in `ScenarioService` behind `useScenario()`/`useEffectiveResults()`.

State hooks wrap `useSyncExternalStore`:

```ts
export const useSettings = () => { const s = useService(SettingsService); return useSyncExternalStore(s.subscribe, s.getSnapshot); };
export const useScenario = () => { const s = useService(ScenarioService); return useSyncExternalStore(s.subscribe, s.getSnapshot); };
export const useEffectiveResults = () => { /* scenario snapshot → scenario.effectiveResults() */ };
```

Components never call `localStorage`, `new Date()` for "today", or construct services themselves. `localStorageStore` (try/catch around every access, as today) and `systemClock` live in `apps/web/src/di`.

## 4. Web app: `apps/web`

- `App.tsx` is the shell only: navbar with wordmark, Blueprint `Tabs`, footer (keep the "independent fan project" line).
- One folder per tab under `pages/`, each exporting one top-level component (`DashboardPage`, `PredictionsPage`, …). Feature-local components and hooks stay in their folder. A feature never imports from another feature; anything shared moves to `shared/`.
- Pages read effective results via `useEffectiveResults()`, scenario rows via `useScenario()`, and scenario actions via `useService(ScenarioService)`. Settings come from `useSettings()`; local UI state (sort, drawer, form fields) stays in each page.
- Prop-drilling of `results` / `settings` / setters from `App` is replaced by `useSettings()`, `useEffectiveResults()` and `useService(...)`.
- `go(tab)` navigation (used by Dashboard and the navbar badge) lives in a small tab context (`state/tab-navigation.tsx`).
- `styles.css` is split into `styles/theme.css` (CSS vars, Blueprint overrides), `styles/layout.css` and per-feature CSS where it's feature-specific. Same rules, same selectors, same mobile breakpoints. Check at 400px width.
- Brand guidance in the current `AGENTS.md` (colors, type, chart palette, trademark don'ts) carries over unchanged.

## 5. Data

### 5.1 Files

```
data/
├─ films.yaml
├─ bodies.yaml          # bodies with nested events, tiers, weights, dates, status
├─ categories.yaml      # full award-category registry + labels + person flag + split bases
├─ targets.yaml         # Oscars/GG/BAFTA/SAG, their categories, slots, event refs
├─ shortlists.yaml      # OSCAR_SHORTLIST (intl, doc)
├─ festivals.yaml       # recap blurbs
├─ calendar.yaml        # UPCOMING_EXTRA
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

The model constants (`TYPE_VALUE`, boost multipliers, cross-lift percentages, curve parameters) stay in TypeScript in `prediction/`. They're model code, not season data.

Moving targets into `targets.yaml` is optional. If it complicates the snapshot work, keep `TARGETS` in `prediction/targets.ts` and note it.

**Current slice.** `films.yaml`, `bodies.yaml`, `categories.yaml`, `shortlists.yaml`, `festivals.yaml`, `calendar.yaml` and `results/<bodyId>.yaml` have all moved; the legacy `results/prototype.ts` result rows are gone. The Body+event remodel (§3.3) has landed: `bodies.yaml` carries merged bodies with nested `events` (`${bodyId}.${kind}` ids), pseudo-bodies are gone from live data, and a results file name maps to the real body id with `nominations:`/`winners:` sections resolving to that body's events. `targets.yaml` is still TypeScript (`prediction/targets.ts`). `pnpm validate` (`packages/core/scripts/validate.ts`) is the canonical check for editors; `apps/web/season-data-plugin.ts` parses the same files at build/dev time and full-reloads on YAML edits (see the plugin docs links in that file). `categories.yaml` is the complete award-category registry, not just the prediction/base categories: it also defines `cast`, the combined `scr` screenplay award, and the six Globe split categories (each with a `base` pointer to its base category). Every event must list the award category ids it can produce in `cats`; festival recaps name their award `body` explicitly when they have one (the noncompetitive `nyff` row leaves it out).

### 5.2 Schema and validation

- Zod schemas in `core/src/data/schema.ts` parse each file and brand IDs.
- `parseSeasonData(files, warn): SeasonData` parses everything, then checks referential integrity. It throws an aggregated error listing every problem with file and path, and reports non-fatal warnings through the `warn` callback.
- Integrity checks (errors): unknown film / body / category id (including a category `base` pointing at an unregistered id and a festival `body` missing from `bodies.yaml`); an event `id` that isn't `toEventId(body.id, kind)` or a duplicated event id or kind within a body; result category not in the event's required `cats`; a `nominations:`/`winners:` section in `results/<bodyId>.yaml` that names a kind the body has no event for; a nonempty festival `topFilm` without a `body`; duplicate results (same event, cat, type, film, person — including against the derived shortlist rows; identical rows under different events are allowed); shortlist film not in `films.yaml`.
- There are no special-case category ids: `cast`, `scr` and the Globe splits `pic_d`/`pic_mc`/`act_d`/`act_mc`/`actr_d`/`actr_mc` are ordinary registry entries. A split category declares `base` (e.g. `pic_d` → `pic`); bodies that award a split list the split id itself in `cats`. The film-dependent `scr`/`oscr`/`ascr` routing stays runtime logic in `CatalogService.baseCategory`.
- `SeasonData.results` order is deterministic but data-file defined: bodies in catalog order, each body's rows in file order grouped by `nominations:`/`winners:` section then category, with every row stamped with the resolved event id. `shortlists.yaml` remains canonical for Oscar shortlists; its rows are derived into `results` at the `oscars_sl.winners` position.
- Warnings (printed, not fatal): person names within edit distance ≤ 2 of each other for the same film (e.g. "Inde Navarrette" vs "Inde Navarete").
- `pnpm validate` runs `core/scripts/validate.ts`, which reads `data/` from disk (or an optional fixture directory argument) and calls `parseSeasonData`. It exits non-zero on errors.

### 5.3 Loading

A small Vite plugin in `apps/web/vite.config.ts` exposes `virtual:season-data`. At build/dev time it reads `data/**/*.yaml`, runs `parseSeasonData`, and emits the validated result as a JSON module. So:
- The browser bundle contains no YAML parser or zod.
- Invalid data fails `vite build` and shows an error overlay in `vite dev`.
- Editing a YAML file hot-reloads.

## 6. Persistence

- `createServices` reads and writes `grouch-v1` through the injected `KeyValueStore`. The shape is `{ version: 1, weights, nomValue, crossBlend, scenario }`. `weights` is keyed by `EventId`, and scenario results use `event`.
- If `grouch-v1` is missing and `awards-tracker-v1` exists, migrate it once: map legacy weight keys and scenario `body` fields through `LEGACY_EVENT_IDS`, drop entries that don't map, and write `grouch-v1` immediately. Canonical weight keys take precedence over aliases. The old key is left in place.
- Corrupt or unversioned data falls back to defaults without retrying migration. An unsupported numeric version also falls back to defaults but is left untouched by writes.
- `SettingsService` and `ScenarioService` persist through one shared record: the record is read once at composition, and every write carries the latest snapshots of both, so saving either preserves the other.

## 7. Testing

### 7.1 Golden snapshots (parity)

Captured **before any logic moves**, from the prototype engine as ported in Phase 1.

- The frozen files in `packages/core/test/golden/*.json` were captured from the legacy engine and are now compared against `PredictionService`:
  - `predict()` for every target × category, sorted by key, under these settings: (a) defaults; (b) `nomValue: 0.5`; (c) `crossBlend: false`; (d) defaults plus a scenario with a nomination lock, a winner lock, and a full slate of locked noms in one category.
  - `filmTotals()` under (a) and (b).
- Numbers are rounded to 1e-9 to absorb float-order noise.
- After Phase 4, the comparison maps legacy body ids in `sources` through `LEGACY_EVENT_IDS`. Contender keys, scores, `nomP`, `winP`, `locked`, `fixed` must match exactly (after rounding). Each contender's `sources` compare unordered: source order is not semantic.
- Goldens are never regenerated in this project. A golden diff means a parity bug.

### 7.2 Invariants (Vitest, `core`)

For every target × category under default settings and under scenario (d):
- `Σ winP = 1` (±1e-9) whenever there are any candidates
- For non-fixed, non-full, oversubscribed fields, the raw logistic curve sums to the open slots (±1e-3). The legacy 0.99 cap can reduce the published sum by at most 0.01 per capped contender; undersubscribed fields use the legacy 0.97-capped fallback. The frozen snapshots retain both behaviors.
- Fixed categories: every `nomP = 1`, and the candidate set equals the fixed field
- A locked nominee has `nomP = 1`; a locked winner has `winP = 1` and everyone else `0`
- Eligibility: Oscar intl/doc candidates are all on the shortlist; SAG cast excludes docs and animation

### 7.3 Other tests
- `parseSeasonData` accepts the real `data/` and rejects fixtures for each integrity error.
- Settings/scenario persistence and legacy migration, with a fake store.
- `CalendarService` with a fixed clock.
- One web smoke test (Vitest + jsdom + Testing Library): render `<App>` with real data and an in-memory store, assert every tab renders without throwing.

## 8. Allowed deviations from the prototype

Only these. Anything else that changes visible behavior is a bug.

1. **Today's date** comes from the system clock instead of the hardcoded `2026-12-19`. Affects countdowns and which events count as upcoming.
2. **localStorage key** is `grouch-v1`, with one-time migration from `awards-tracker-v1` (§6).
3. **Formatting**: Prettier reformats all code.
4. **Derived event labels**: Bodies-tab and What-If rows for events are labeled from body name + event kind (e.g. "Producers Guild — winners"), which may differ slightly from the prototype's hand-written pseudo-body names ("Producers Guild — winner"). Short labels follow the existing `(N)` / `(W)` pattern.

## 9. CI and deploy

`ci.yml` runs on every PR and on push to `main`:
1. `pnpm install --frozen-lockfile` (via `pnpm/action-setup`, Node 22, pnpm cache)
2. `pnpm typecheck` (all packages)
3. `pnpm lint`, including import boundaries:
   - `@grouch/core` `package.json` `exports` exposes only `.` (and per-module subpaths if wanted), so deep imports from web don't resolve
   - an ESLint `no-restricted-imports` rule inside `core` forbids importing another module's files except its `index.ts` (tests exempt)
   - ESLint forbids `react`, `react-dom` and `@blueprintjs/*` imports in `core`
4. `pnpm format:check` (Biome)
5. `pnpm test` (Vitest, all packages)
6. `pnpm validate`
7. `pnpm build` with `BASE_PATH=/grouch/`

`deploy.yml` runs on push to `main`: the same install + build, then `actions/upload-pages-artifact` and `actions/deploy-pages`. Pages source is "GitHub Actions". Deploy only runs if CI passed (`workflow_run` on CI success, or deploy as a job that `needs` the CI job in one workflow; pick one).

Root scripts: `dev`, `build`, `preview`, `typecheck`, `lint`, `format`, `format:check`, `test`, `validate`.

## 10. Delivery plan

One PR per phase. Each PR leaves `main` green and deployable.

| # | Phase | Done when |
|---|---|---|
| 1 | **Scaffold + port as-is.** `git init`, workspace, tooling, CI, deploy workflow. Copy the prototype `src/` into `apps/web/src` unchanged (bar Prettier). Drop single-file build. Copy `brand/grouch-mark.svg`. `gh repo create grouch --public`, enable Pages. | Site live at `<user>.github.io/grouch/` and identical to the prototype; CI green. |
| 2 | **Golden snapshots.** Add `capture-golden.ts`, commit goldens from the legacy engine, add a test comparing the legacy engine to the goldens. | Goldens committed; test green. |
| 3 | **Extract stateless services.** Create `@grouch/core` with `catalog`, `results`, `prediction`, `calendar`, branded IDs, `createServices` (stateless parts). Data still in TS for now, moved into `core`. Web calls services via `ServicesProvider`/`useService`. Add invariant tests. Delete `apps/web/src/engine.ts`. | Golden + invariant tests pass against `core`. |
| 4 | **Data to YAML + events remodel.** Write `data/`, zod schemas, `parseSeasonData`, `pnpm validate`, the Vite virtual module. Convert pseudo-bodies to Body + events, Results to `event`, weights to per-event. Generate the YAML with a one-off script from the TS data, then delete the TS data. | `pnpm validate` green in CI; goldens pass via `LEGACY_EVENT_IDS`; `NOMSRC` gone. |
| 5 | **Stateful services.** `Store` base, `SettingsService`, `ScenarioService`, `KeyValueStore`, `Clock`, `grouch-v1` persistence + legacy migration, hooks. Remove state and `localStorage` from `App.tsx`. Real clock replaces `TODAY`. | Migration tests pass; What-If and weight sliders behave as before and survive reload. |
| 6 | **Split the UI.** Feature folders, `shared/`, split CSS, tab context. `App.tsx` is the shell only. Web smoke test. | `App.tsx` under ~80 lines; no feature imports another; smoke test green; checked at 400px. |
| 7 | **Docs.** Slim `AGENTS.md` (run, module map, DI rules, links). `CLAUDE.md` one-line pointer. Write `docs/GLOSSARY.md`, move the roadmap to `docs/ROADMAP.md` (pipeline next) and data provenance / known gaps to `docs/DATA-PROVENANCE.md`. Update README. | Docs reflect the new structure; nothing in them references removed files. |

## 11. Glossary seed (for `docs/GLOSSARY.md`)

- **Body**: an organization that gives awards (NYFCC, PGA, Cannes). Has a tier and one or more events.
- **Event**: one announcement by a body: nominations or winners. Has a date, status and weight.
- **Tier**: S guilds/BAFTA · A televised precursors · B major critics & honors · C festivals & shortlists · D regional critics.
- **Result**: one outcome at an event: win, nom, runner-up or list mention, for a film (and person) in a category.
- **Category**: base categories `pic dir act actr sact sactr oscr ascr intl anim doc`; `scr` is generic screenplay routed by the film; `cast` is SAG ensemble; `*_d` / `*_mc` are Globe drama / musical-comedy splits.
- **Contender**: a `film|person` pair competing in a category. Person names must match exactly across bodies.
- **Target**: a show we predict (Oscars, Globes, BAFTA, SAG, CCA, DGA, PGA, WGA). Has target categories with **slots**.
- **Fixed field**: a target category whose nominees are already announced (e.g. Globes).
- **Scenario**: the user's What-If results, layered on top of real results.
- **Lock**: a scenario result that forces a nomination (`nomP = 1`) or a win (`winP = 1`).
- **Weight**: how much an event's results count. Default per event; user-adjustable.
