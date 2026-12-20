import type { CatalogService } from "../catalog";
import type { EventId } from "../data";
import type { Result, ResultsService } from "../results";
import { Store, type KeyValueStore } from "../shared";
import { defaultSettings, type Settings } from "./defaults";
import { loadSettings, saveSettings } from "./persistence";

/** Stateful settings service: event weights, nomination value, cross-blend,
 *  and (until the scenario service lands) the persisted scenario rows. */
export class SettingsService extends Store<Settings> {
  private scenario: readonly Result[];
  private readonly canWrite: boolean;

  constructor(
    private readonly catalog: CatalogService,
    results: ResultsService,
    private readonly store: KeyValueStore,
  ) {
    const loaded = loadSettings(catalog, results, store);
    super(loaded.settings);
    this.scenario = loaded.scenario;
    this.canWrite = loaded.canWrite;
    if (loaded.migrated) this.persist(loaded.settings);
  }

  getScenario(): readonly Result[] {
    return this.scenario;
  }

  saveScenario(scenario: readonly Result[]): void {
    if (this.scenario === scenario) return;
    this.scenario = scenario;
    this.persist(this.getSnapshot());
  }

  protected persist(settings: Settings): void {
    if (this.canWrite) saveSettings(this.store, settings, this.scenario);
  }

  setWeight = (event: EventId, weight: number): void => {
    const s = this.getSnapshot();
    if (
      !this.catalog.getEvent(event) ||
      !Number.isFinite(weight) ||
      weight < 0 ||
      s.weights[event] === weight
    )
      return;
    this.setState({ ...s, weights: { ...s.weights, [event]: weight } });
  };

  resetWeights = (): void => {
    const s = this.getSnapshot();
    const { weights } = defaultSettings(this.catalog);
    if (this.catalog.events.every(({ id }) => s.weights[id] === weights[id]))
      return;
    this.setState({ ...s, weights });
  };

  setNomValue = (nomValue: number): void => {
    const s = this.getSnapshot();
    if (
      !Number.isFinite(nomValue) ||
      nomValue < 0 ||
      nomValue > 1 ||
      s.nomValue === nomValue
    )
      return;
    this.setState({ ...s, nomValue });
  };

  setCrossBlend = (crossBlend: boolean): void => {
    const s = this.getSnapshot();
    if (s.crossBlend === crossBlend) return;
    this.setState({ ...s, crossBlend });
  };
}
