import type { CatalogService } from "../catalog";
import type { Result, ResultsService } from "../results";
import { CONFIDENCE_CONFIG, defaultSettings, type Settings } from "../settings";
import { computeConfidence, type PredictionConfidence } from "./confidence";
import { type EvidenceCoverage, evidenceCoverage } from "./coverage";
import {
  eligible,
  type FilmTotal,
  filmTotals as filmTotalsModel,
  type ModelDeps,
  type Prediction,
  predict as predictModel,
} from "./model";
import {
  buildTargets,
  type Target,
  type TargetCat,
  type TargetId,
} from "./targets";

export type {
  ConfidenceLabel,
  PredictionConfidence,
} from "./confidence";
export type { EvidenceCoverage } from "./coverage";
export type { FilmTotal, Prediction } from "./model";

/** A contender that can be locked in a target category. `inScoredField`
 *  marks membership in the current predict() field, which already includes
 *  effective locks. */
export interface ContenderPoolEntry
  extends Pick<Prediction, "key" | "film" | "person" | "label"> {
  readonly inScoredField: boolean;
}
export type { Settings } from "../settings";
export type { Target, TargetCat, TargetId } from "./targets";

type Memo = {
  predictions: Map<TargetId, WeakMap<TargetCat, readonly Prediction[]>>;
  coverage: Map<TargetId, WeakMap<TargetCat, EvidenceCoverage>>;
  confidence: Map<
    TargetId,
    WeakMap<TargetCat, Map<number, PredictionConfidence>>
  >;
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
    this.targets = buildTargets(catalog.categories);
    this.targetIndex = new Map(this.targets.map((t) => [t.id, t]));
    this.deps = { catalog, resultsService: results };
  }

  getTarget(id: TargetId): Target {
    const target = this.targetIndex.get(id);
    if (!target) throw new Error(`Unknown prediction target: ${id}`);
    return target;
  }

  defaultSettings(): Settings {
    return defaultSettings(this.catalog);
  }

  private memoize(results: readonly Result[], settings: Settings): Memo {
    let bySettings = this.memo.get(results);
    if (!bySettings) {
      bySettings = new WeakMap();
      this.memo.set(results, bySettings);
    }
    let memo = bySettings.get(settings);
    if (!memo) {
      memo = {
        predictions: new Map(),
        coverage: new Map(),
        confidence: new Map(),
      };
      bySettings.set(settings, memo);
    }
    return memo;
  }

  /** Evidence coverage for a target category: injected base results are the
   *  "real" set, `results` is the caller's effective set (base or base +
   *  scenario). */
  coverage(
    id: TargetId,
    cat: TargetCat,
    results: readonly Result[],
    settings: Settings,
  ): EvidenceCoverage {
    const memo = this.memoize(results, settings);
    let byCat = memo.coverage.get(id);
    if (!byCat) {
      byCat = new WeakMap();
      memo.coverage.set(id, byCat);
    }
    const cached = byCat.get(cat);
    if (cached) return cached;
    const cov = evidenceCoverage(
      this.deps.catalog,
      this.getTarget(id),
      cat,
      this.deps.resultsService.all,
      results,
      settings,
    );
    byCat.set(cat, cov);
    return cov;
  }

  /** Reported evidence share across all of a target's categories from real
   *  results only; 0 when no evidence is scheduled at all. */
  seasonCoverage(id: TargetId, settings: Settings): number {
    const target = this.getTarget(id);
    const real = this.deps.resultsService.all;
    let reported = 0;
    let scheduled = 0;
    for (const cat of target.cats) {
      const cov = this.coverage(id, cat, real, settings);
      reported += cov.reportedWeight;
      scheduled += cov.scheduledWeight;
    }
    return scheduled === 0 ? 0 : reported / scheduled;
  }

  /** Coverage-driven temperature: full coverage keeps the authored curves,
   *  no coverage flattens them toward the configured floor. */
  private temperatureFactor(
    id: TargetId,
    cat: TargetCat,
    results: readonly Result[],
    settings: Settings,
  ): number {
    if (!settings.temperProbabilities) return 1;
    return (
      CONFIDENCE_CONFIG.coverageFloor +
      (1 - CONFIDENCE_CONFIG.coverageFloor) *
        this.coverage(id, cat, results, settings).real
    );
  }

  /** Seeded stability analysis over `results` (the effective set): hold
   *  rate for the central win leader, per-contender win-probability bands,
   *  decisiveness, gap and a coverage-aware label. */
  confidence(
    id: TargetId,
    cat: TargetCat,
    results: readonly Result[],
    settings: Settings,
    seed: number = CONFIDENCE_CONFIG.seed,
  ): PredictionConfidence {
    const memo = this.memoize(results, settings);
    let byCat = memo.confidence.get(id);
    if (!byCat) {
      byCat = new WeakMap();
      memo.confidence.set(id, byCat);
    }
    let bySeed = byCat.get(cat);
    if (!bySeed) {
      bySeed = new Map();
      byCat.set(cat, bySeed);
    }
    const cached = bySeed.get(seed);
    if (cached) return cached;
    const target = this.getTarget(id);
    const real = this.coverage(id, cat, results, settings).real;
    const conf = computeConfidence(
      this.deps,
      target,
      cat,
      results,
      settings,
      this.predict(id, cat, results, settings),
      real,
      this.temperatureFactor(id, cat, results, settings),
      seed,
    );
    bySeed.set(seed, conf);
    return conf;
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
      this.temperatureFactor(id, cat, results, settings),
    );
    byCat.set(cat, preds);
    return preds;
  }

  /**
   * Every contender that could be locked in the target category: announced
   * nominees only for fixed fields (returned in announced order), known
   * film|person pairs from any result in the base category for person
   * categories, or all eligible catalog films otherwise. Non-fixed pools
   * sort announced entries first — the nominations preceding `announcedFor`
   * in `announcedCategory` — then alphabetically by label.
   */
  contenderPool(
    id: TargetId,
    cat: TargetCat,
    results: readonly Result[],
    {
      settings = this.defaultSettings(),
      announcedFor = this.getTarget(id).winEvent,
      announcedCategory = cat.id,
    }: {
      settings?: Settings;
      announcedFor?: Result["event"];
      announcedCategory?: Result["cat"];
    } = {},
  ): readonly ContenderPoolEntry[] {
    const scored = new Set(
      this.predict(id, cat, results, settings).map((p) => p.key),
    );
    const people = this.catalog.getCategory(cat.base)?.person;
    const { resultsService } = this.deps;
    const pool = new Map<string, ContenderPoolEntry>();
    const add = (film: Result["film"], person?: string) => {
      const key = resultsService.keyOf(film, person);
      pool.set(key, {
        key,
        film,
        person,
        label: resultsService.labelOf(film, person),
        inScoredField: scored.has(key),
      });
    };
    if (cat.fixedFrom) {
      for (const r of resultsService
        .byEventCategory(cat.fixedFrom, cat.id, results)
        .filter((r) => r.type === "nom")) {
        add(r.film, people ? r.person : undefined);
      }
      return [...pool.values()];
    }
    if (people) {
      for (const r of results) {
        if (
          r.person &&
          this.catalog.baseCategory(r.cat, r.film) === cat.base &&
          this.catalog.getFilm(r.film) &&
          eligible(this.deps, id, cat.base, r.film)
        )
          add(r.film, r.person);
      }
    } else {
      for (const film of this.catalog.films) {
        if (eligible(this.deps, id, cat.base, film.id)) add(film.id);
      }
    }
    const announced = new Set(
      resultsService
        .nominationsFor(announcedFor)
        .filter(
          (r) =>
            r.cat === announcedCategory ||
            this.catalog.baseCategory(r.cat, r.film) === announcedCategory,
        )
        .map((r) =>
          resultsService.keyOf(r.film, people ? r.person : undefined),
        ),
    );
    return [...pool.values()].sort(
      (a, b) =>
        Number(announced.has(b.key)) - Number(announced.has(a.key)) ||
        a.label.localeCompare(b.label),
    );
  }

  /**
   * Picker options for a simulated event, including unmodeled precursor events.
   * The target fallback avoids applying Oscar shortlists to non-target
   * ceremonies.
   */
  eventContenderPool(
    event: Result["event"],
    category: Result["cat"],
    results: readonly Result[],
    settings: Settings,
  ): readonly ContenderPoolEntry[] {
    const target = this.targets.find(
      (t) => t.nomEvent === event || t.winEvent === event,
    );
    const fallback = this.getTarget(
      category === "intl" || category === "doc" ? "bafta" : "oscars",
    );
    const model = target ?? fallback;
    const cat =
      model.cats.find((c) => c.id === category) ??
      (!target
        ? model.cats.find((c) => c.id === this.catalog.baseCategory(category))
        : undefined);
    return cat
      ? this.contenderPool(model.id, cat, results, {
          settings,
          announcedFor: event,
          announcedCategory: category,
        })
      : [];
  }

  /** Top contenders by nomination then win probability; locked rows stay
   *  visible even when they sort beyond `limit`. */
  topPredictions(
    id: TargetId,
    cat: TargetCat,
    results: readonly Result[],
    settings: Settings,
    limit = 12,
  ): readonly Prediction[] {
    return [...this.predict(id, cat, results, settings)]
      .sort((a, b) => b.nomP - a.nomP || b.winP - a.winP)
      .filter((p, i) => i < limit || p.locked !== undefined);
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
