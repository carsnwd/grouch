import type { CatalogService } from "../catalog";
import type { EventId } from "../data";
import type { Result, ResultsService } from "../results";
import type { KeyValueStore } from "../shared";
import { CONFIDENCE_CONFIG, defaultSettings, type Settings } from "./defaults";
import { LEGACY_EVENT_IDS } from "./legacy-event-ids";

const STORAGE_KEY = "grouch-v1";
const LEGACY_KEY = "awards-tracker-v1";

const legacyEvent = (id: string): EventId | undefined => {
  const event = LEGACY_EVENT_IDS[id];
  return typeof event === "string" ? event : undefined;
};

interface NormalizedState {
  weights: Settings["weights"];
  nomValue?: number;
  snubValue?: number;
  crossBlend?: boolean;
  temperProbabilities?: boolean;
  stabilitySigma?: number;
  scenario: readonly Result[];
}

/** Normalize a persisted blob into canonical event-keyed settings and
 *  scenario rows. Unknown/corrupt entries are dropped. Legacy aliases are
 *  only honored when reading the old storage key (`legacy` flag). */
function normalize(
  value: unknown,
  catalog: CatalogService,
  resultsService: ResultsService,
  legacy: boolean,
): NormalizedState {
  const out: NormalizedState = { weights: {}, scenario: [] };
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
    const legacyWeights: Record<string, number> = {};
    const canonical: Record<string, number> = {};
    for (const [id, w] of Object.entries(rawWeights)) {
      if (typeof w !== "number" || !Number.isFinite(w) || w < 0) continue;
      if (catalog.getEvent(id as EventId) !== undefined) {
        canonical[id] = w;
      } else if (legacy) {
        const event = legacyEvent(id);
        if (event !== undefined && catalog.getEvent(event) !== undefined)
          legacyWeights[event] = w;
      }
    }
    out.weights = { ...legacyWeights, ...canonical };
  }

  if (
    typeof raw.nomValue === "number" &&
    Number.isFinite(raw.nomValue) &&
    raw.nomValue >= 0 &&
    raw.nomValue <= 1
  ) {
    out.nomValue = raw.nomValue;
  }
  if (
    typeof raw.snubValue === "number" &&
    Number.isFinite(raw.snubValue) &&
    raw.snubValue >= 0 &&
    raw.snubValue <= 1
  ) {
    out.snubValue = raw.snubValue;
  }
  if (typeof raw.crossBlend === "boolean") {
    out.crossBlend = raw.crossBlend;
  }
  if (typeof raw.temperProbabilities === "boolean") {
    out.temperProbabilities = raw.temperProbabilities;
  }
  if (
    typeof raw.stabilitySigma === "number" &&
    Number.isFinite(raw.stabilitySigma) &&
    raw.stabilitySigma >= 0 &&
    raw.stabilitySigma <= CONFIDENCE_CONFIG.maxSigma
  ) {
    out.stabilitySigma = raw.stabilitySigma;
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
        if (legacy && typeof r.body === "string") {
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

export interface LoadedSettings {
  settings: Settings;
  scenario: readonly Result[];
  /** True when the legacy key was found and the caller should write the
   *  canonical envelope once to mark the migration. */
  migrated: boolean;
  /** False while a newer, unsupported stored version occupies the key so
   *  that v1 writes never clobber it. */
  canWrite: boolean;
}

const merged = (
  defaults: Settings,
  n: NormalizedState,
  rest: Omit<LoadedSettings, "settings" | "scenario">,
): LoadedSettings => ({
  settings: {
    weights: { ...defaults.weights, ...n.weights },
    nomValue: n.nomValue ?? defaults.nomValue,
    snubValue: n.snubValue ?? defaults.snubValue,
    crossBlend: n.crossBlend ?? defaults.crossBlend,
    temperProbabilities: n.temperProbabilities ?? defaults.temperProbabilities,
    stabilitySigma: n.stabilitySigma ?? defaults.stabilitySigma,
  },
  scenario: n.scenario,
  ...rest,
});

export function loadSettings(
  catalog: CatalogService,
  results: ResultsService,
  store: KeyValueStore,
): LoadedSettings {
  const defaults = defaultSettings(catalog);
  const fresh: LoadedSettings = {
    settings: defaults,
    scenario: [],
    migrated: false,
    canWrite: true,
  };

  let storedCurrent: string | null;
  try {
    storedCurrent = store.get(STORAGE_KEY);
  } catch {
    // Storage unreadable: serve defaults without touching anything else.
    return fresh;
  }

  if (storedCurrent !== null) {
    let current: unknown;
    try {
      current = JSON.parse(storedCurrent);
    } catch {
      current = undefined;
    }
    const version =
      typeof current === "object" && current !== null && !Array.isArray(current)
        ? (current as Record<string, unknown>).version
        : undefined;
    if (version === 1)
      return merged(defaults, normalize(current, catalog, results, false), {
        migrated: false,
        canWrite: true,
      });
    if (typeof version === "number")
      // A newer version owns the key; never overwrite it.
      return { ...fresh, canWrite: false };
    // Malformed or unversioned data under the current key: defaults,
    // without revisiting the legacy key.
    return fresh;
  }

  // No current key: a legacy blob migrates once. A missing key is a fresh
  // start that needs no write; a read failure is treated as missing.
  let storedLegacy: string | null;
  try {
    storedLegacy = store.get(LEGACY_KEY);
  } catch {
    storedLegacy = null;
  }
  if (storedLegacy === null) return fresh;

  let legacy: unknown;
  try {
    legacy = JSON.parse(storedLegacy);
  } catch {
    legacy = undefined;
  }
  return merged(defaults, normalize(legacy, catalog, results, true), {
    migrated: true,
    canWrite: true,
  });
}

export function saveSettings(
  store: KeyValueStore,
  settings: Settings,
  scenario: readonly Result[],
): void {
  try {
    store.set(
      STORAGE_KEY,
      JSON.stringify({ version: 1, ...settings, scenario }),
    );
  } catch {
    // Storage may be disabled or full.
  }
}
