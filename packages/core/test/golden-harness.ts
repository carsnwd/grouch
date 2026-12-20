// Only golden.test.ts may import this harness; all other tests use live fixtures.

import { createServices } from "../src";
import { parseSeasonData } from "../src/data/season-data";
import { SCENARIO_RESULTS } from "./scenario-fixture";
import type { FilmTotal, Prediction, Result, Settings, TargetId } from "../src";

export function round9(n: number): number {
  const r = Math.round(n * 1e9) / 1e9;
  return Object.is(r, -0) ? 0 : r;
}

const frozenFiles = import.meta.glob<string>(
  "./golden/data/{*,results/*}.yaml",
  {
    query: "?raw",
    import: "default",
    eager: true,
  },
);

const services = createServices({
  data: parseSeasonData(
    Object.fromEntries(
      Object.entries(frozenFiles).map(([path, content]) => [
        path.slice("./golden/data/".length),
        content,
      ]),
    ),
  ),
  clock: { today: () => "2026-12-19" },
  store: { get: () => null, set: () => {} },
});
export const { results, prediction } = services;

export interface GoldenVariant {
  name: string;
  results: readonly Result[];
  settings: Settings;
}

/** Frozen snapshots predate probability tempering: the golden predict
 *  variants always run untempered. */
const untempered = () => ({
  ...prediction.defaultSettings(),
  temperProbabilities: false,
});

/** The four predict() input variants, keyed to their golden snapshot files. */
export function predictVariants(): GoldenVariant[] {
  return [
    {
      name: "predict-defaults",
      results: results.all,
      settings: untempered(),
    },
    {
      name: "predict-nom-value-0.5",
      results: results.all,
      settings: { ...untempered(), nomValue: 0.5 },
    },
    {
      name: "predict-cross-blend-off",
      results: results.all,
      settings: { ...untempered(), crossBlend: false },
    },
    {
      name: "predict-scenario",
      results: [...results.all, ...SCENARIO_RESULTS],
      settings: untempered(),
    },
  ];
}

/** The filmTotals() input variants, keyed to their golden snapshot files. */
export function filmTotalVariants(): GoldenVariant[] {
  return [
    {
      name: "film-totals-defaults",
      results: results.all,
      settings: prediction.defaultSettings(),
    },
    {
      name: "film-totals-nom-value-0.5",
      results: results.all,
      settings: { ...prediction.defaultSettings(), nomValue: 0.5 },
    },
  ];
}

const byKey = (a: { key: string }, b: { key: string }) =>
  a.key < b.key ? -1 : a.key > b.key ? 1 : 0;

/** Targets whose predictions are locked in by the frozen golden snapshots. */
export const FROZEN_TARGET_IDS = [
  "oscars",
  "gg",
  "bafta",
  "sag",
] as const satisfies readonly TargetId[];
export type FrozenTargetId = (typeof FROZEN_TARGET_IDS)[number];

export type NormalizedPrediction = ReturnType<typeof normalizePrediction>;

function normalizePrediction(p: Prediction) {
  return {
    key: p.key,
    film: p.film,
    label: p.label,
    score: round9(p.score),
    nomP: round9(p.nomP),
    winP: round9(p.winP),
    sources: p.sources.map((s) => ({
      event: s.event,
      type: s.type,
      cat: s.cat,
      ...(s.note !== undefined ? { note: s.note } : {}),
    })),
    fixed: p.fixed,
    ...(p.person !== undefined ? { person: p.person } : {}),
    ...(p.locked !== undefined ? { locked: p.locked } : {}),
  };
}

/** Deterministic predict() snapshot: every frozen target x category,
 *  contenders sorted by key (code-unit order), numbers rounded to 9
 *  decimals. */
export function capturePredictions(
  effectiveResults: readonly Result[],
  settings: Settings,
): Record<
  FrozenTargetId,
  Record<string, ReturnType<typeof normalizePrediction>[]>
> {
  const out = {} as Record<
    FrozenTargetId,
    Record<string, ReturnType<typeof normalizePrediction>[]>
  >;
  for (const id of FROZEN_TARGET_IDS) {
    const target = prediction.getTarget(id);
    const cats: Record<string, ReturnType<typeof normalizePrediction>[]> = {};
    for (const tc of target.cats) {
      cats[tc.id] = prediction
        .predict(target.id, tc, effectiveResults, settings)
        .slice()
        .sort(byKey)
        .map(normalizePrediction);
    }
    out[id] = cats;
  }
  return out;
}

/** Deterministic filmTotals() snapshot with rounded scores and sorted
 *  byTier keys. */
export function captureFilmTotals(
  effectiveResults: readonly Result[],
  settings: Settings,
): FilmTotal[] {
  return prediction.filmTotals(effectiveResults, settings).map((t) => ({
    film: t.film,
    title: t.title,
    wins: t.wins,
    noms: t.noms,
    score: round9(t.score),
    byTier: Object.fromEntries(
      Object.entries(t.byTier)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => [k, round9(v ?? 0)]),
    ),
    timeline: t.timeline.map((e) => ({ date: e.date, score: round9(e.score) })),
  }));
}
