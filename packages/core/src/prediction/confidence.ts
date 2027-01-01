import { legacyBaseCategoryId } from "../data";
import type { Result } from "../results";
import { CONFIDENCE_CONFIG, type Settings } from "../settings";
import {
  categoryContenders,
  fieldCandidates,
  fieldProbabilities,
  type ModelDeps,
  type Prediction,
  type ScoringRow,
  withSnubs,
} from "./model";
import type { Target, TargetCat } from "./targets";

const CAST = legacyBaseCategoryId("cast");

export type ConfidenceLabel = "Low" | "Medium" | "High";

export interface PredictionConfidence {
  readonly label: ConfidenceLabel;
  /** Share of seeded draws where the central win leader stays on top;
   *  null when the field is empty. */
  readonly holdRate: number | null;
  /** 1 − entropy/log(n) of the central win distribution, clamped to
   *  [0,1]; 1 for a singleton field, null when empty. */
  readonly decisiveness: number | null;
  /** Central leader's win probability minus the runner-up's (0 when there
   *  is no runner-up); null when the field is empty. */
  readonly gap: number | null;
  /** [p10, p90] win-probability band per contender key across draws. */
  readonly ranges: ReadonlyMap<string, readonly [number, number]>;
}

/** Prepared per-draw inputs: the central field's scores decomposed into a
 *  constant intercept plus sparse [event slot, weighted contribution]
 *  terms, so a draw only rescales nonzero event weights — the field, its
 *  locks and its labels never get rebuilt. */
interface PreparedDraw {
  readonly keys: readonly string[];
  readonly intercepts: readonly number[];
  readonly sparse: readonly (readonly [number, number][])[];
  /** Event slots in stable catalog order (nonzero current weight only). */
  readonly slots: number;
  readonly fixed: boolean;
  readonly lockNoms: readonly string[];
  readonly lockWin: string | undefined;
}

export function prepareDraw(
  deps: ModelDeps,
  target: Target,
  tc: TargetCat,
  results: readonly Result[],
  s: Settings,
): PreparedDraw {
  const field = fieldCandidates(deps, target, tc, results, s);
  const scoringRows = withSnubs(deps, target, tc, results);

  const keyIndices = new Map(field.cands.map((c, i) => [c.key, i]));
  // Seed event-local scoring with the central scored field (not the
  // post-lock field — a contender forced in by a lock or a fixed slate
  // without a scoring basis earns no cross-category lift centrally either).
  // The cast proxy counts picture strength and the picture→director lift
  // counts picture strength, so both need contenders whose rows live in
  // other events.
  const fieldContenders =
    tc.base === CAST || tc.base === "dir"
      ? categoryContenders(deps, target, tc, scoringRows, s)
      : undefined;

  const rowsByEvent = new Map<string, ScoringRow[]>();
  for (const r of scoringRows) {
    const list = rowsByEvent.get(r.event);
    if (list) list.push(r);
    else rowsByEvent.set(r.event, [r]);
  }

  const sparse: [number, number][][] = field.cands.map(() => []);
  let slots = 0;
  for (const event of deps.catalog.events) {
    if ((s.weights[event.id] ?? 0) === 0) continue;
    const slot = slots++;
    const rows = rowsByEvent.get(event.id);
    if (!rows?.length) continue;
    // The contribution is already scaled by the event's actual weight; a
    // draw only multiplies it by the perturbation factor.
    for (const c of categoryContenders(
      deps,
      target,
      tc,
      rows,
      s,
      fieldContenders,
    )) {
      const index = keyIndices.get(c.key);
      if (index === undefined) continue;
      // The cast proxy's 0.8·noms term counts people, not weight; it moves
      // to the intercept below.
      const value = tc.base === CAST ? c.score - 0.8 * c.noms : c.score;
      if (value !== 0) sparse[index].push([slot, value]);
    }
  }
  const intercepts = field.cands.map((c) =>
    tc.base === CAST ? 0.8 * c.noms : 0,
  );
  return {
    keys: field.cands.map((c) => c.key),
    intercepts,
    sparse,
    slots,
    fixed: field.fixed,
    lockNoms: field.lockNoms,
    lockWin: field.lockWin,
  };
}

const percentile = (sorted: readonly number[], p: number): number => {
  const index = p * (sorted.length - 1);
  const lo = Math.floor(index);
  const hi = Math.ceil(index);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (index - lo);
};

/** Coverage asks whether the evidence has arrived, hold rate whether the
 *  leader survives weight noise, and gap whether the race is close: a
 *  stable leader in a near tie is still a coin flip. */
const labelFor = (real: number, hold: number, gap: number): ConfidenceLabel =>
  real < CONFIDENCE_CONFIG.lowCoverage ||
  hold < CONFIDENCE_CONFIG.lowHoldRate ||
  gap < CONFIDENCE_CONFIG.lowGap
    ? "Low"
    : real >= CONFIDENCE_CONFIG.highCoverage &&
        hold >= CONFIDENCE_CONFIG.highHoldRate &&
        gap >= CONFIDENCE_CONFIG.highGap
      ? "High"
      : "Medium";

/** Seeded Monte-Carlo stability: every draw rescales all nonzero event
 *  weights once by exp(σ·N(0,1)) in catalog order, re-scores the prepared
 *  linear contributions and re-runs the same lock-aware probability code
 *  as the central path. Coverage is never perturbed — the real temperature
 *  factor is fixed for the whole run. */
export function computeConfidence(
  deps: ModelDeps,
  target: Target,
  tc: TargetCat,
  results: readonly Result[],
  s: Settings,
  central: readonly Prediction[],
  realCoverage: number,
  temperatureFactor: number,
  seed: number,
): PredictionConfidence {
  if (central.length === 0) {
    return {
      label: "Low",
      holdRate: null,
      decisiveness: null,
      gap: null,
      ranges: new Map(),
    };
  }

  // Central leader: first-listed highest winP.
  let leaderIndex = 0;
  for (let i = 1; i < central.length; i++)
    if (central[i].winP > central[leaderIndex].winP) leaderIndex = i;

  let first = 0;
  let second = 0;
  let entropy = 0;
  for (const p of central) {
    if (p.winP > first) {
      second = first;
      first = p.winP;
    } else if (p.winP > second) {
      second = p.winP;
    }
    if (p.winP > 0) entropy -= p.winP * Math.log(p.winP);
  }
  const gap = first - second;
  const decisiveness =
    central.length === 1
      ? 1
      : Math.min(1, Math.max(0, 1 - entropy / Math.log(central.length)));

  if (s.stabilitySigma === 0) {
    return {
      label: labelFor(realCoverage, 1, gap),
      holdRate: 1,
      decisiveness,
      gap,
      ranges: new Map(central.map((p) => [p.key, [p.winP, p.winP] as const])),
    };
  }

  const prepared = prepareDraw(deps, target, tc, results, s);

  let state = seed >>> 0;
  const uniform = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return (state + 0.5) / 4294967296;
  };
  const normal = () =>
    Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());

  const draws = CONFIDENCE_CONFIG.draws;
  const count = prepared.keys.length;
  const drawCands = prepared.keys.map((key) => ({ key, score: 0 }));
  const factors = new Array<number>(prepared.slots);
  const samples = drawCands.map(() => new Array<number>(draws));
  let holds = 0;
  for (let d = 0; d < draws; d++) {
    for (let slot = 0; slot < prepared.slots; slot++)
      factors[slot] = Math.exp(s.stabilitySigma * normal());
    for (let i = 0; i < count; i++) {
      let score = prepared.intercepts[i];
      for (const [slot, value] of prepared.sparse[i])
        score += factors[slot] * value;
      drawCands[i].score = score;
    }
    const { winP } = fieldProbabilities(
      drawCands,
      tc.slots,
      prepared.fixed,
      prepared.lockNoms,
      prepared.lockWin,
      temperatureFactor,
    );
    // Draw leader prefers central order on ties (strictly higher wins).
    let best = 0;
    for (let i = 1; i < count; i++) if (winP[i] > winP[best]) best = i;
    if (best === leaderIndex) holds++;
    for (let i = 0; i < count; i++) samples[i][d] = winP[i];
  }

  const ranges = new Map<string, readonly [number, number]>();
  for (let i = 0; i < count; i++) {
    const ordered = samples[i].slice().sort((a, b) => a - b);
    ranges.set(prepared.keys[i], [
      percentile(ordered, 0.1),
      percentile(ordered, 0.9),
    ]);
  }
  const holdRate = holds / draws;
  return {
    label: labelFor(realCoverage, holdRate, gap),
    holdRate,
    decisiveness,
    gap,
    ranges,
  };
}
