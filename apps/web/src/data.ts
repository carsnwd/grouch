// Awards season 2026–27 dataset. Results researched as of Dec 19, 2026.
import { type CategoryId, legacyBodyId, toEventId } from "@grouch/core";
import { services } from "./di/services";

export type {
  Body,
  Cat,
  Film,
  Result,
  RType,
  Status,
  Tier,
} from "@grouch/core";

// Compatibility exports for tabs that have not migrated to DI.
const { catalog } = services;
export const CATS = catalog.categories;
export const FILMS = catalog.films;
export const BODIES = catalog.bodies;
export const TIERS = catalog.tiers;
export const catLabel = (id: CategoryId) => catalog.categoryLabel(id);
export const filmById = Object.fromEntries(
  FILMS.map((film) => [film.id, film]),
);
export const bodyById = Object.fromEntries(
  BODIES.map((body) => [body.id, body]),
);
export const OSCARS_SL = toEventId(legacyBodyId("oscars_sl"), "winners");
