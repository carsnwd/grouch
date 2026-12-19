export { CatalogService } from "./catalog";
export type {
  Body,
  CatalogData,
  Category,
  Festival,
  Film,
  Status,
  Tier,
} from "./catalog";
export type { BodyId, Cat, CategoryId, EventId, FilmId } from "./data";
// Prototype fixture; web's composition root uses it until the YAML pipeline lands.
export { prototypeCatalogData } from "./catalog";
export { createServices } from "./services";
export type { ServiceDeps, Services } from "./services";
