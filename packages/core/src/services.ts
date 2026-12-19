import { CatalogService, prototypeCatalogData } from "./catalog";
import type { CatalogData } from "./catalog";

export function createServices(data: CatalogData = prototypeCatalogData) {
  return { catalog: new CatalogService(data) };
}
export type Services = ReturnType<typeof createServices>;
