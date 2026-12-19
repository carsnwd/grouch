import type { Result } from "../src/data";
import {
  baseResults,
  defaultSettings,
  type FilmTotal,
  filmTotals,
  type Prediction,
  predict,
  type Settings,
  TARGETS,
  type TargetId,
} from "../src/engine";

export function round9(n: number): number {
  const r = Math.round(n * 1e9) / 1e9;
  return Object.is(r, -0) ? 0 : r;
}

/** Extra results that exercise scenario locks: nomination locks, a winner
 *  lock, a winner lock on a fixed-field (Globes) category, and a fully
 *  locked category (5/5 slots in Oscars Animated). */
export const SCENARIO_RESULTS: Result[] = [
  { body: "oscar_n", cat: "pic", type: "nom", film: "odyssey" },
  {
    body: "oscar_n",
    cat: "act",
    type: "nom",
    film: "odyssey",
    person: "Matt Damon",
  },
  {
    body: "oscar_w",
    cat: "dir",
    type: "win",
    film: "bola",
    person: "Javier Calvo & Javier Ambrossi",
  },
  { body: "gg_w", cat: "pic_d", type: "win", film: "odyssey" },
  { body: "oscar_n", cat: "anim", type: "nom", film: "wildwood" },
  { body: "oscar_n", cat: "anim", type: "nom", film: "coyote" },
  { body: "oscar_n", cat: "anim", type: "nom", film: "ironboy" },
  { body: "oscar_n", cat: "anim", type: "nom", film: "toystory5" },
  { body: "oscar_n", cat: "anim", type: "nom", film: "raygunn" },
];

export interface GoldenVariant {
  name: string;
  results: Result[];
  settings: Settings;
}

/** The four predict() input variants, keyed to their golden snapshot files. */
export function predictVariants(): GoldenVariant[] {
  return [
    {
      name: "predict-defaults",
      results: baseResults,
      settings: defaultSettings(),
    },
    {
      name: "predict-nom-value-0.5",
      results: baseResults,
      settings: { ...defaultSettings(), nomValue: 0.5 },
    },
    {
      name: "predict-cross-blend-off",
      results: baseResults,
      settings: { ...defaultSettings(), crossBlend: false },
    },
    {
      name: "predict-scenario",
      results: [...baseResults, ...SCENARIO_RESULTS],
      settings: defaultSettings(),
    },
  ];
}

/** The filmTotals() input variants, keyed to their golden snapshot files. */
export function filmTotalVariants(): GoldenVariant[] {
  return [
    {
      name: "film-totals-defaults",
      results: baseResults,
      settings: defaultSettings(),
    },
    {
      name: "film-totals-nom-value-0.5",
      results: baseResults,
      settings: { ...defaultSettings(), nomValue: 0.5 },
    },
  ];
}

const byKey = (a: { key: string }, b: { key: string }) =>
  a.key < b.key ? -1 : a.key > b.key ? 1 : 0;

function normalizePrediction(p: Prediction): Prediction {
  const out: Prediction = {
    key: p.key,
    film: p.film,
    label: p.label,
    score: round9(p.score),
    nomP: round9(p.nomP),
    winP: round9(p.winP),
    sources: p.sources.map((s) => {
      const src: Prediction["sources"][number] = {
        body: s.body,
        type: s.type,
        cat: s.cat,
      };
      if (s.note !== undefined) src.note = s.note;
      return src;
    }),
    fixed: p.fixed,
  };
  if (p.person !== undefined) out.person = p.person;
  if (p.locked !== undefined) out.locked = p.locked;
  return out;
}

/** Deterministic predict() snapshot: every target x category, contenders
 *  sorted by key (code-unit order), numbers rounded to 9 decimals. */
export function capturePredictions(
  results: Result[],
  settings: Settings,
): Record<TargetId, Record<string, Prediction[]>> {
  const out = {} as Record<TargetId, Record<string, Prediction[]>>;
  for (const target of TARGETS) {
    const cats: Record<string, Prediction[]> = {};
    for (const tc of target.cats) {
      cats[tc.id] = predict(target.id, tc, results, settings)
        .slice()
        .sort(byKey)
        .map(normalizePrediction);
    }
    out[target.id] = cats;
  }
  return out;
}

/** Deterministic filmTotals() snapshot with rounded scores and sorted
 *  byTier keys. */
export function captureFilmTotals(
  results: Result[],
  settings: Settings,
): FilmTotal[] {
  return filmTotals(results, settings).map((t) => ({
    film: t.film,
    title: t.title,
    wins: t.wins,
    noms: t.noms,
    score: round9(t.score),
    byTier: Object.fromEntries(
      Object.entries(t.byTier)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => [k, round9(v)]),
    ),
    timeline: t.timeline.map((e) => ({ date: e.date, score: round9(e.score) })),
  }));
}
