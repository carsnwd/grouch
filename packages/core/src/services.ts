import { CatalogService } from "./catalog";
import type { CatalogData } from "./catalog";

export interface ServiceDeps {
  data: CatalogData;
}

export function createServices({ data }: ServiceDeps) {
  return { catalog: new CatalogService(data) };
}
export type Services = ReturnType<typeof createServices>;
