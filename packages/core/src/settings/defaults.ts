import type { CatalogService } from "../catalog";
import type { EventId } from "../data";

export interface Settings {
  readonly weights: Readonly<Partial<Record<EventId, number>>>;
  readonly nomValue: number;
  /** Share of a nominations event's weight lost for missing its field. */
  readonly snubValue: number;
  readonly crossBlend: boolean;
  readonly temperProbabilities: boolean;
  readonly stabilitySigma: number;
}

export const DEFAULT_NOM_VALUE = 0.35;
export const DEFAULT_SNUB_VALUE = 0.15;

/** Knobs for evidence coverage, probability tempering and the seeded
 *  stability draws behind prediction confidence. */
export const CONFIDENCE_CONFIG = {
  draws: 300,
  seed: 20261219,
  defaultSigma: 0.5,
  maxSigma: 1,
  coverageFloor: 0.4,
  lowCoverage: 0.3,
  lowHoldRate: 0.6,
  /** Leader's win probability minus the runner-up's. */
  lowGap: 0.1,
  highCoverage: 0.6,
  highHoldRate: 0.85,
  highGap: 0.3,
} as const;

export function defaultSettings(catalog: CatalogService): Settings {
  return {
    weights: Object.fromEntries(catalog.events.map((e) => [e.id, e.weight])),
    nomValue: DEFAULT_NOM_VALUE,
    snubValue: DEFAULT_SNUB_VALUE,
    crossBlend: true,
    temperProbabilities: true,
    stabilitySigma: CONFIDENCE_CONFIG.defaultSigma,
  };
}
