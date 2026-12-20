import type { CatalogService } from "../catalog";
import type { EventId } from "../data";

export interface Settings {
  readonly weights: Readonly<Partial<Record<EventId, number>>>;
  readonly nomValue: number;
  readonly crossBlend: boolean;
  readonly temperProbabilities: boolean;
  readonly stabilitySigma: number;
}

export const DEFAULT_NOM_VALUE = 0.35;

/** Knobs for evidence coverage, probability tempering and the seeded
 *  stability draws behind prediction confidence. */
export const CONFIDENCE_CONFIG = {
  draws: 300,
  seed: 20261219,
  defaultSigma: 0.35,
  maxSigma: 1,
  coverageFloor: 0.4,
  lowCoverage: 0.35,
  lowHoldRate: 0.55,
  highCoverage: 0.6,
  highHoldRate: 0.8,
} as const;

export function defaultSettings(catalog: CatalogService): Settings {
  return {
    weights: Object.fromEntries(catalog.events.map((e) => [e.id, e.weight])),
    nomValue: DEFAULT_NOM_VALUE,
    crossBlend: true,
    temperProbabilities: true,
    stabilitySigma: CONFIDENCE_CONFIG.defaultSigma,
  };
}
