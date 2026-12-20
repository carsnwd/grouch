import { createServices } from "../src";
import { resultSchema } from "../src/data/schema";
import { seasonData, unavailableStore } from "./season-fixture";
import type { FilmTotal, Prediction, Result, Settings, TargetId } from "../src";

export function round9(n: number): number {
  const r = Math.round(n * 1e9) / 1e9;
  return Object.is(r, -0) ? 0 : r;
}

const services = createServices({
  data: seasonData,
  clock: { today: () => "2026-12-19" },
  store: unavailableStore,
});
export const { catalog, results, prediction } = services;

/** Extra results that exercise scenario locks: nomination locks, a winner
 *  lock, a winner lock on a fixed-field (Globes) category, and a fully
 *  locked category (5/5 slots in Oscars Animated). */
export const SCENARIO_RESULTS: readonly Result[] = [
  { event: "oscar.nominations", cat: "pic", type: "nom", film: "odyssey" },
  {
    event: "oscar.nominations",
    cat: "act",
    type: "nom",
    film: "odyssey",
    person: "Matt Damon",
  },
  {
    event: "oscar.winners",
    cat: "dir",
    type: "win",
    film: "bola",
    person: "Javier Calvo & Javier Ambrossi",
  },
  { event: "gg.winners", cat: "pic_d", type: "win", film: "odyssey" },
  { event: "oscar.nominations", cat: "anim", type: "nom", film: "wildwood" },
  { event: "oscar.nominations", cat: "anim", type: "nom", film: "coyote" },
  { event: "oscar.nominations", cat: "anim", type: "nom", film: "ironboy" },
  { event: "oscar.nominations", cat: "anim", type: "nom", film: "toystory5" },
  { event: "oscar.nominations", cat: "anim", type: "nom", film: "raygunn" },
].map((row) => resultSchema.parse(row));

export interface GoldenVariant {
  name: string;
  results: readonly Result[];
  settings: Settings;
}

/** The four predict() input variants, keyed to their golden snapshot files. */
export function predictVariants(): GoldenVariant[] {
  return [
    {
      name: "predict-defaults",
      results: results.all,
      settings: prediction.defaultSettings(),
    },
    {
      name: "predict-nom-value-0.5",
      results: results.all,
      settings: { ...prediction.defaultSettings(), nomValue: 0.5 },
    },
    {
      name: "predict-cross-blend-off",
      results: results.all,
      settings: { ...prediction.defaultSettings(), crossBlend: false },
    },
    {
      name: "predict-scenario",
      results: [...results.all, ...SCENARIO_RESULTS],
      settings: prediction.defaultSettings(),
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
