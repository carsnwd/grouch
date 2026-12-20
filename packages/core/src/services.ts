import { CalendarService, type Clock } from "./calendar";
import { CatalogService } from "./catalog";
import type { SeasonData } from "./data";
import { PredictionService } from "./prediction";
import { ResultsService } from "./results";
import type { Result } from "./results";
import { ScenarioService } from "./scenario";
import { loadSettings, saveSettings, SettingsService } from "./settings";
import type { KeyValueStore } from "./shared";

export interface ServiceDeps {
  data: SeasonData;
  results?: readonly Result[];
  clock: Clock;
  store: KeyValueStore;
}

export function createServices({
  data,
  results: rows = data.results,
  clock,
  store,
}: ServiceDeps) {
  const catalog = new CatalogService(data);
  const results = new ResultsService(rows, catalog);
  const loaded = loadSettings(catalog, results, store);
  // One record serves both services: every write carries the latest
  // snapshots of each, even while storage fails or is unavailable.
  function persist(): void {
    if (loaded.canWrite)
      saveSettings(store, settings.getSnapshot(), scenario.getSnapshot());
  }
  const settings = new SettingsService(catalog, loaded.settings, persist);
  const scenario = new ScenarioService(results, loaded.scenario, persist);
  if (loaded.migrated) persist();
  return {
    catalog,
    results,
    settings,
    scenario,
    prediction: new PredictionService(catalog, results),
    calendar: new CalendarService(catalog, data.calendarExtras, clock),
  };
}
export type Services = ReturnType<typeof createServices>;
