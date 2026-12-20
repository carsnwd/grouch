import { legacyBaseCategoryId } from "../data";
import type { BodyId, CategoryId, FilmId } from "../data";
import type { Body, CatalogData, Category, Film } from "./types";
export type {
  Body,
  CatalogData,
  Category,
  Festival,
  Film,
  Status,
  Tier,
} from "./types";

const SCR = legacyBaseCategoryId("scr");
const OSCR = legacyBaseCategoryId("oscr");
const ASCR = legacyBaseCategoryId("ascr");

export class CatalogService {
  private readonly filmIndex: ReadonlyMap<FilmId, Film>;
  private readonly bodyIndex: ReadonlyMap<BodyId, Body>;
  private readonly categoryIndex: ReadonlyMap<CategoryId, Category>;

  constructor(private readonly data: CatalogData) {
    this.filmIndex = new Map(data.films.map((film) => [film.id, film]));
    this.bodyIndex = new Map(data.bodies.map((body) => [body.id, body]));
    this.categoryIndex = new Map(
      data.categories.map((category) => [category.id, category]),
    );
  }

  get films() {
    return this.data.films;
  }
  get bodies() {
    return this.data.bodies;
  }
  get categories() {
    return this.data.categories;
  }
  get tiers() {
    return this.data.tiers;
  }
  get festivals() {
    return this.data.festivals;
  }

  getFilm(id: FilmId): Film | undefined {
    return this.filmIndex.get(id);
  }
  getBody(id: BodyId): Body | undefined {
    return this.bodyIndex.get(id);
  }
  getCategory(id: CategoryId): Category | undefined {
    return this.categoryIndex.get(id);
  }

  categoryLabel(id: CategoryId): string {
    // Scenario rows can carry unregistered ids; fall back to the raw id.
    return this.getCategory(id)?.label ?? id;
  }

  /** Label a grouped result category such as a Globes `pic_d`/`pic_mc` row:
   *  split labels live in the registry, so this is `categoryLabel`. */
  categoryGroupLabel(id: CategoryId): string {
    return this.categoryLabel(id);
  }

  /** Map a result's category to a base Oscar-style category. Split
   *  categories (e.g. the Globe `*_d`/`*_mc` ids) read their `base` from the
   *  registry; screenplay stays film-dependent. When no film is given,
   *  screenplay categories route to original (the legacy default). */
  baseCategory(category: CategoryId, film?: FilmId): CategoryId {
    if (category === SCR || category === OSCR || category === ASCR) {
      return film !== undefined && this.getFilm(film)?.scr === "a"
        ? ASCR
        : OSCR;
    }
    return this.getCategory(category)?.base ?? category;
  }
}
