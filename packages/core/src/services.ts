import { CalendarService, type Clock } from "./calendar";
import { CatalogService } from "./catalog";
import type { SeasonData } from "./data";
import { PredictionService } from "./prediction";
import { ResultsService } from "./results";
import type { Result } from "./results";
import { SettingsService } from "./settings";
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
  return {
    catalog,
    results,
    settings: new SettingsService(catalog, results, store),
    prediction: new PredictionService(catalog, results),
    calendar: new CalendarService(catalog, data.calendarExtras, clock),
  };
}
export type Services = ReturnType<typeof createServices>;
