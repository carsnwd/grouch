export { prototypeCatalogData } from "./prototype";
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

export class CatalogService {
  private readonly filmIndex: ReadonlyMap<string, Film>;
  private readonly bodyIndex: ReadonlyMap<string, Body>;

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

  getFilm(id: string): Film | undefined {
    return this.filmIndex.get(id);
  }
  getBody(id: string): Body | undefined {
    return this.bodyIndex.get(id);
  }

  categoryLabel(id: string): string {
    return (
      this.categories.find((category) => category.id === id)?.label ??
      (id === "cast" ? "Cast / Ensemble" : id === "scr" ? "Screenplay" : id)
    );
  }

  baseCategory(category: string, film: string): string {
    switch (category) {
      case "scr":
      case "oscr":
      case "ascr":
        return this.getFilm(film)?.scr === "a" ? "ascr" : "oscr";
      case "pic_d":
      case "pic_mc":
        return "pic";
      case "act_d":
      case "act_mc":
        return "act";
      case "actr_d":
      case "actr_mc":
        return "actr";
      default:
        return category;
    }
  }
}
