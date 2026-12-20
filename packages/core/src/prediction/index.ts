import type { CatalogService } from "../catalog";
import type { Result, ResultsService } from "../results";
import {
  type FilmTotal,
  filmTotals as filmTotalsModel,
  type ModelDeps,
  type Prediction,
  predict as predictModel,
  type Settings,
  TYPE_VALUE,
} from "./model";
import {
  buildTargets,
  type Target,
  type TargetCat,
  type TargetId,
} from "./targets";

export type { FilmTotal, Prediction, Settings } from "./model";
export type { Target, TargetCat, TargetId } from "./targets";

type Memo = {
  predictions: Map<TargetId, WeakMap<TargetCat, readonly Prediction[]>>;
  filmTotals?: readonly FilmTotal[];
};

/**
 * Stateless prediction service. The `results`, `settings` and `TargetCat`
 * arguments are immutable snapshots memoized by object identity: callers must
 * not mutate them between calls, and must copy the returned arrays before
 * sorting them.
 */
export class PredictionService {
  readonly targets: readonly Target[];
  private readonly targetIndex: ReadonlyMap<TargetId, Target>;
  private readonly deps: ModelDeps;
  private readonly memo = new WeakMap<
    readonly Result[],
    WeakMap<Settings, Memo>
  >();

  constructor(
    private readonly catalog: CatalogService,
    results: ResultsService,
  ) {
    this.targets = buildTargets(catalog.bodies, catalog.categories);
    this.targetIndex = new Map(this.targets.map((t) => [t.id, t]));
    this.deps = { catalog, resultsService: results };
  }

  getTarget(id: TargetId): Target {
    const target = this.targetIndex.get(id);
    if (!target) throw new Error(`Unknown prediction target: ${id}`);
    return target;
  }

  defaultSettings(): Settings {
    return {
      weights: Object.fromEntries(
        this.catalog.bodies.map((b) => [b.id, b.weight]),
      ),
      nomValue: TYPE_VALUE.nom,
      crossBlend: true,
    };
  }

  private memoize(results: readonly Result[], settings: Settings): Memo {
    let bySettings = this.memo.get(results);
    if (!bySettings) {
      bySettings = new WeakMap();
      this.memo.set(results, bySettings);
    }
    let memo = bySettings.get(settings);
    if (!memo) {
      memo = { predictions: new Map() };
      bySettings.set(settings, memo);
    }
    return memo;
  }

  predict(
    id: TargetId,
    cat: TargetCat,
    results: readonly Result[],
    settings: Settings,
  ): readonly Prediction[] {
    const memo = this.memoize(results, settings);
    let byCat = memo.predictions.get(id);
    if (!byCat) {
      byCat = new WeakMap();
      memo.predictions.set(id, byCat);
    }
    const cached = byCat.get(cat);
    if (cached) return cached;
    const preds = predictModel(
      this.deps,
      this.getTarget(id),
      cat,
      results,
      settings,
    );
    byCat.set(cat, preds);
    return preds;
  }

  topPredictions(
    id: TargetId,
    cat: TargetCat,
    results: readonly Result[],
    settings: Settings,
    limit = 12,
  ): readonly Prediction[] {
    return [...this.predict(id, cat, results, settings)]
      .sort((a, b) => b.nomP - a.nomP || b.winP - a.winP)
      .slice(0, limit);
  }

  filmTotals(
    results: readonly Result[],
    settings: Settings,
  ): readonly FilmTotal[] {
    const memo = this.memoize(results, settings);
    let totals = memo.filmTotals;
    if (!totals) {
      totals = filmTotalsModel(this.deps, results, settings);
      memo.filmTotals = totals;
    }
    return totals;
  }
}
