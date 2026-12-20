# Roadmap

Work is tracked in [GitHub issues](https://github.com/carsnwd/grouch/issues); each issue is one PR. Site deployment to GitHub Pages is pending [#2](https://github.com/carsnwd/grouch/issues/2) — the site is not deployed yet.

## Next: Claude data-update pipeline

When an awards body announces results, the data update should arrive as a **pull request Carson approves** — nothing auto-merges.

- A scheduled GitHub Action (daily during the season, using the proposed `anthropics/claude-code-action`) with `ANTHROPIC_API_KEY` held only in GitHub Actions secrets. The prompt:
  1. Reads `data/bodies.yaml` for events whose date has passed but whose status is still `upcoming`.
  2. Researches the published results.
  3. Edits the body's file in `data/results/` and flips only the matching event's status to `announced` in `data/bodies.yaml`, leaving other events unchanged.
  4. Runs `pnpm validate`.
  5. Opens a PR listing every change with a source URL per body.
- Fallback: manual PRs, editable in the GitHub mobile app.
- No scrapers for Wikipedia or news sites — their table shapes change all season.

## Filed follow-ups

### UX and data

- [#13](https://github.com/carsnwd/grouch/issues/13) Predictions: toggleable lock buttons
- [#23](https://github.com/carsnwd/grouch/issues/23) Rename current-season film ids to `title-year`
- [#24](https://github.com/carsnwd/grouch/issues/24) Mobile navbar: collapse tabs into a hamburger menu

### Fitted statistical model

Replace the hand-set weights with weights **fitted on past seasons**, keeping today's model available as **Manual**. Fitting runs offline; the browser only ships the fitted numbers. A model change ships only if it beats Manual in a forward-chained backtest — one that trains only on past seasons, the way a real forecast would.

- [#16](https://github.com/carsnwd/grouch/issues/16) Fitted model tracer: Oscar Best Picture end to end
- [#17](https://github.com/carsnwd/grouch/issues/17) Widen history and fitted winner model to all Oscar categories
- [#18](https://github.com/carsnwd/grouch/issues/18) Fitted nomination model (Oscars)
- [#19](https://github.com/carsnwd/grouch/issues/19) Fit the other targets: Globes, BAFTA, SAG, CCA, DGA, PGA, WGA
- [#20](https://github.com/carsnwd/grouch/issues/20) Model Report tab
- [#21](https://github.com/carsnwd/grouch/issues/21) Confidence indicator: coverage, stability and tempering (Phase A)
- [#22](https://github.com/carsnwd/grouch/issues/22) Explainability: per-contender Why panel

## Later: unfiled ideas

- Add craft categories (cinematography, editing, score, song, etc.).
- Make Predictions and What-If URL-addressable (e.g. `#oscars-pic`).
- A "season so far" changelog generated from merged data PRs.

## Parked statistical-model work

Filed work is #16–#22. The ideas below are intentionally not filed yet. Each one must improve forward-chained log loss in the backtest ([#16](https://github.com/carsnwd/grouch/issues/16), [#20](https://github.com/carsnwd/grouch/issues/20)) before it's adopted.

- **Critics correlation:** regional critics herd. Compare raw counts, critics *share* (wins ÷ active groups), a first-principal-component "consensus" factor, and effective-number-of-groups discounting.
- **Snub features:** "eligible but not nominated" features for SAG (incl. ensemble), PGA, DGA, WGA, BAFTA, using each body's `first_season` so pre-existence seasons aren't snubs. Expected example: SAG ensemble snub → Best Picture.
- **Uncertainty intervals:** bootstrap over seasons (~200 refits, Web Worker) or a Laplace approximation; show `87% [72–94]` and whiskers; check interval coverage in backtest.
- **Monte Carlo season simulator + pivotal events:** simulate remaining precursors ~10k times (seeded, Worker), conditional tables P(Oscar | X wins E), and rank upcoming events by expected information gain. **Note:** this would make What-If condition the simulation instead of adding fake results, which changes the lock semantics from [#13](https://github.com/carsnwd/grouch/issues/13), so design it together with #13.
- **Best Picture preferential ballot (IRV):** first-choice strength + breadth, synthetic ranked ballots, IRV count inside the simulator; adopt only if it beats the plain conditional logit on 2009+ seasons.
- **Pundits & prediction markets:** Phase A shows a display-only Pundits panel (expert consensus, Gold Derby odds, market prices next to Grouch's number). Phase B covers modeling (ensemble / residual "buzz" / early prior), handling endogeneity. Data rules: check each source's terms, record facts only (rankings/odds, date, URL) as dated snapshots in a proposed `signals` subdirectory of `data/`, never live fetches or copied text.
- **Recency weighting & eras:** exponential season decay with half-life chosen by forward-chaining, effective sample size reported, era breaks (2009 BP expansion, 2016+ Academy expansion, 2020 pandemic/BAFTA reforms, 2023 Globes electorate, 2025 SAG → Actor Awards rename) as interactions or resets, optional time-varying coefficients. Precomputed half-life options rather than a live refit slider (fitting is offline).
- **Confidence Phase B:** stage-aware calibration from history (as-of checkpoints: Dec 1, Dec 20, post-CCA, post-SAG noms, post-Oscar noms, post-BAFTA, post-guilds), per-checkpoint temperatures, simulation-based "chance the frontrunner changes", combined parameter + outcome uncertainty. Needs history ([#17](https://github.com/carsnwd/grouch/issues/17)), the simulator, and [#21](https://github.com/carsnwd/grouch/issues/21).

Dropped: DuckDB-WASM and the Lab SQL tab — features stay plain TypeScript in `packages/core` instead.
