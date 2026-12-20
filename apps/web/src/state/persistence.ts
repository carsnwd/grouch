import {
  type CatalogService,
  type EventId,
  LEGACY_EVENT_IDS,
  type Result,
  type ResultsService,
  type Settings,
} from "@grouch/core";

export interface PersistedState {
  weights: Settings["weights"];
  nomValue?: number;
  crossBlend?: boolean;
  scenario: readonly Result[];
}

const legacyEvent = (id: string): EventId | undefined => {
  const event = LEGACY_EVENT_IDS[id];
  return typeof event === "string" ? event : undefined;
};

/** Normalize a persisted blob (any version) into canonical event-keyed
 *  settings and scenario rows. Unknown/corrupt entries are dropped. */
export function loadPersisted(
  value: unknown,
  catalog: CatalogService,
  resultsService: ResultsService,
): PersistedState {
  const out: PersistedState = { weights: {}, scenario: [] };
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return out;
  const raw = value as Record<string, unknown>;

  const rawWeights = raw.weights;
  if (
    typeof rawWeights === "object" &&
    rawWeights !== null &&
    !Array.isArray(rawWeights)
  ) {
    // Canonical event keys win over legacy aliases regardless of order.
    const legacy: Record<string, number> = {};
    const canonical: Record<string, number> = {};
    for (const [id, w] of Object.entries(rawWeights)) {
      if (typeof w !== "number" || !Number.isFinite(w) || w < 0) continue;
      if (catalog.getEvent(id as EventId) !== undefined) {
        canonical[id] = w;
      } else {
        const event = legacyEvent(id);
        if (event !== undefined && catalog.getEvent(event) !== undefined)
          legacy[event] = w;
      }
    }
    out.weights = { ...legacy, ...canonical };
  }

  if (typeof raw.nomValue === "number" && Number.isFinite(raw.nomValue)) {
    out.nomValue = raw.nomValue;
  }
  if (typeof raw.crossBlend === "boolean") {
    out.crossBlend = raw.crossBlend;
  }

  const scenario = Array.isArray(raw.scenario)
    ? raw.scenario.flatMap((row) => {
        if (typeof row !== "object" || row === null || Array.isArray(row))
          return [];
        const r = row as Record<string, unknown>;
        if (r.event !== undefined) {
          return typeof r.event === "string" &&
            catalog.getEvent(r.event as EventId) !== undefined
            ? [row]
            : [];
        }
        if (typeof r.body === "string") {
          const event = legacyEvent(r.body);
          return event !== undefined && catalog.getEvent(event) !== undefined
            ? [{ ...r, event }]
            : [];
        }
        return [];
      })
    : [];
  out.scenario = resultsService.parseStored(scenario);
  return out;
}
