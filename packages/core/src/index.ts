export { CalendarService, prototypeCalendarExtras } from "./calendar";
export type { Clock } from "./calendar";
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
export { PredictionService } from "./prediction";
export type {
  FilmTotal,
  Prediction,
  Settings,
  Target,
  TargetCat,
  TargetId,
} from "./prediction";
export { ResultsService } from "./results";
export type { Result, RType } from "./results";
// Prototype fixtures; web's composition root uses them until the YAML pipeline lands.
export { prototypeCatalogData } from "./catalog";
export { prototypeResults } from "./results";
export { createServices } from "./services";
export type { ServiceDeps, Services } from "./services";
