import type { AwardEvent, Body, CatalogService } from "../catalog";
import type { CategoryId } from "../data";
import { legacyBaseCategoryId } from "../data";
import type { Result } from "../results";
import type { Settings } from "../settings";
import type { Target, TargetCat, TargetId } from "./targets";

const SCR = legacyBaseCategoryId("scr");
const OSCR = legacyBaseCategoryId("oscr");
const ASCR = legacyBaseCategoryId("ascr");
const SCREENPLAY_IDS = new Set<string>([SCR, OSCR, ASCR]);

/** Per-target adjustment of an event's weight by the announcing body:
 *  BAFTA reads UK bodies higher, SAG and the Globes discount festival
 *  bodies. Shared by the scoring boost (which adds the film-level British
 *  factor on top) and by evidence coverage. */
export function eventRelevanceMultiplier(
  target: TargetId | null,
  body: Body | undefined,
): number {
  let m = 1;
  if (!body) return m;
  if (target === "bafta" && body.uk) m *= 1.6;
  if (target === "sag" && body.kind === "festival") m *= 0.6;
  if (target === "gg" && body.kind === "festival") m *= 0.8;
  return m;
}

/** Whether an event's declared category structurally covers the target
 *  category. Split declarations (`pic_d`, `act_mc`…) resolve through their
 *  registered base; screenplay declarations are film-dependent in
 *  `baseCategory`, so they are matched without it: a combined `scr`
 *  declaration covers either screenplay base, explicit `oscr`/`ascr`
 *  declarations cover only their own base, and the Globes' combined
 *  screenplay category accepts all three. */
function declaredMatch(
  catalog: CatalogService,
  cat: TargetCat,
  declared: CategoryId,
): boolean {
  if (SCREENPLAY_IDS.has(declared)) {
    if (cat.id === SCR) return true;
    if (declared === OSCR) return cat.base === OSCR;
    if (declared === ASCR) return cat.base === ASCR;
    return cat.base === OSCR || cat.base === ASCR;
  }
  return catalog.baseCategory(declared) === cat.base;
}

/** Whether an observed result row belongs to the target category, using the
 *  film-aware base so screenplay rows land on their film's base. The Globes'
 *  combined screenplay accepts both screenplay bases. */
function rowMatch(
  catalog: CatalogService,
  cat: TargetCat,
  row: Result,
): boolean {
  const base = catalog.baseCategory(row.cat, row.film);
  return (
    base === cat.base || (cat.id === SCR && (base === OSCR || base === ASCR))
  );
}

export interface EvidenceCoverage {
  /** Reported share of scheduled evidence weight, 0–1 (0 when nothing is
   *  scheduled). */
  readonly real: number;
  /** Reported share counting scenario/effective rows too. */
  readonly withSimulated: number;
  readonly reportedWeight: number;
  readonly scheduledWeight: number;
  /** Scheduled events with no reported evidence yet, ISO-date order. */
  readonly pending: readonly AwardEvent[];
}

/** How much of the evidence the model expects for a target category has
 *  actually arrived. The denominator sums each event once — current nonzero
 *  weight times the event relevance multiplier — over events that declare a
 *  matching category and do not belong to the target's own bodies. Only
 *  direct declarations count: cross-blend lifts and the cast proxy are not
 *  evidence, so a category with no scheduled declarations reports 0, not 1.
 *  An event counts as reported when it is announced or carries at least one
 *  matching row in `real`; `effective` (base + scenario) additionally feeds
 *  `withSimulated` without double counting. */
export function evidenceCoverage(
  catalog: CatalogService,
  target: Target,
  cat: TargetCat,
  real: readonly Result[],
  effective: readonly Result[],
  settings: Settings,
): EvidenceCoverage {
  const byEvent = (rows: readonly Result[]) => {
    const m = new Map<string, Result[]>();
    for (const r of rows) {
      const list = m.get(r.event);
      if (list) list.push(r);
      else m.set(r.event, [r]);
    }
    return m;
  };
  const realByEvent = byEvent(real);
  const effectiveByEvent = byEvent(effective);

  let scheduledWeight = 0;
  let reportedWeight = 0;
  let combinedWeight = 0;
  const pending: AwardEvent[] = [];
  for (const event of catalog.events) {
    const weight = settings.weights[event.id] ?? 0;
    if (weight === 0) continue;
    if (target.own.includes(event.body)) continue;
    if (!event.cats.some((declared) => declaredMatch(catalog, cat, declared)))
      continue;
    const contribution =
      weight * eventRelevanceMultiplier(target.id, catalog.getBody(event.body));
    scheduledWeight += contribution;
    const reported =
      event.status === "announced" ||
      (realByEvent.get(event.id)?.some((r) => rowMatch(catalog, cat, r)) ??
        false);
    if (reported) reportedWeight += contribution;
    else pending.push(event);
    if (
      reported ||
      (effectiveByEvent.get(event.id)?.some((r) => rowMatch(catalog, cat, r)) ??
        false)
    )
      combinedWeight += contribution;
  }
  pending.sort((a, b) => a.date.localeCompare(b.date));
  return {
    real: scheduledWeight === 0 ? 0 : reportedWeight / scheduledWeight,
    withSimulated: scheduledWeight === 0 ? 0 : combinedWeight / scheduledWeight,
    reportedWeight,
    scheduledWeight,
    pending,
  };
}
