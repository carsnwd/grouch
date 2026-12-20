import {
  legacyBaseCategoryId,
  legacyCategoryId,
  splitCategorySuffix,
} from "../data";
import type { BodyId, CategoryId, FilmId } from "../data";
import type { Body, CatalogData, Film } from "./types";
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

const BASE_CATEGORY_MAP = new Map<CategoryId, CategoryId>([
  [legacyCategoryId("pic_d"), legacyBaseCategoryId("pic")],
  [legacyCategoryId("pic_mc"), legacyBaseCategoryId("pic")],
  [legacyCategoryId("act_d"), legacyBaseCategoryId("act")],
  [legacyCategoryId("act_mc"), legacyBaseCategoryId("act")],
  [legacyCategoryId("actr_d"), legacyBaseCategoryId("actr")],
  [legacyCategoryId("actr_mc"), legacyBaseCategoryId("actr")],
]);

export class CatalogService {
  private readonly filmIndex: ReadonlyMap<FilmId, Film>;
  private readonly bodyIndex: ReadonlyMap<BodyId, Body>;

  constructor(private readonly data: CatalogData) {
    this.filmIndex = new Map(data.films.map((film) => [film.id, film]));
    this.bodyIndex = new Map(data.bodies.map((body) => [body.id, body]));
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

  categoryLabel(id: CategoryId): string {
    return (
      this.categories.find((category) => category.id === id)?.label ??
      (id === "cast" ? "Cast / Ensemble" : id === "scr" ? "Screenplay" : id)
    );
  }

  /** Label a grouped result category such as a Globes `pic_d`/`pic_mc` row:
   *  `pic_d` → "Picture — Drama", `act_mc` → "Actor — Musical/Comedy",
   *  anything else → categoryLabel(base). */
  categoryGroupLabel(id: CategoryId): string {
    const { base, suffix } = splitCategorySuffix(id);
    const label = this.categoryLabel(base);
    return suffix === "d"
      ? `${label} — Drama`
      : suffix === "mc"
        ? `${label} — Musical/Comedy`
        : label;
  }

  /** Map a result's category to a base Oscar-style category. When no film is
   *  given, screenplay categories route to original (the legacy default). */
  baseCategory(category: CategoryId, film?: FilmId): CategoryId {
    if (category === SCR || category === OSCR || category === ASCR) {
      return film !== undefined && this.getFilm(film)?.scr === "a"
        ? ASCR
        : OSCR;
    }
    return BASE_CATEGORY_MAP.get(category) ?? category;
  }
}
