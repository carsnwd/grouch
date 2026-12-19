// Awards season 2026–27 dataset. Results researched as of Dec 19, 2026.
import type { CategoryId } from "@grouch/core";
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

export const DATA_THROUGH = "2026-12-19";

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

export const UPCOMING_EXTRA = [
  { date: "2026-12-21", label: "Make-Up Artists & Hair Stylists nominations" },
  { date: "2027-01-07", label: "BAFTA longlists" },
  { date: "2027-01-11", label: "Oscar nomination voting opens" },
  { date: "2027-01-14", label: "ACE Eddie nominations" },
];
