import { CatalogService } from "./catalog";
import type { CatalogData } from "./catalog";
import { PredictionService } from "./prediction";
import { ResultsService } from "./results";
import type { Result } from "./results";

export interface ServiceDeps {
  data: CatalogData;
  results?: readonly Result[];
}

export function createServices({ data, results: rows = [] }: ServiceDeps) {
  const catalog = new CatalogService(data);
  const results = new ResultsService(rows, catalog);
  return {
    catalog,
    results,
    prediction: new PredictionService(catalog, results),
  };
}
export type Services = ReturnType<typeof createServices>;
