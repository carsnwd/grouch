export { prototypeResults } from "./prototype";
import type { z } from "zod";
import type { CatalogService } from "../catalog";
import { bodyIdSchema, type resultSchema } from "../data";
import type { BodyId, CategoryId, FilmId } from "../data";

export type Result = Readonly<z.infer<typeof resultSchema>>;
export type RType = Result["type"];

const OSCARS_SL = bodyIdSchema.parse("oscars_sl");

export class ResultsService {
  private readonly shortlists: ReadonlyMap<CategoryId, ReadonlySet<FilmId>>;

  constructor(
    readonly all: readonly Result[],
    private readonly catalog: CatalogService,
  ) {
    const lists = new Map<CategoryId, Set<FilmId>>();
    for (const r of all) {
      if (r.body !== OSCARS_SL || r.type !== "list") continue;
      let set = lists.get(r.cat);
      if (!set) {
        set = new Set();
        lists.set(r.cat, set);
      }
      set.add(r.film);
    }
    this.shortlists = lists;
  }

  byBody(
    body: BodyId,
    effective: readonly Result[] = this.all,
  ): readonly Result[] {
    return effective.filter((r) => r.body === body);
  }

  byCategory(
    cat: CategoryId,
    effective: readonly Result[] = this.all,
  ): readonly Result[] {
    return effective.filter((r) => r.cat === cat);
  }

  byBodyCategory(
    body: BodyId,
    cat: CategoryId,
    effective: readonly Result[] = this.all,
  ): readonly Result[] {
    return effective.filter((r) => r.body === body && r.cat === cat);
  }

  keyOf(film: FilmId, person?: string): string {
    return `${film}|${person ?? ""}`;
  }

  labelOf(film: FilmId, person?: string): string {
    return person || (this.catalog.getFilm(film)?.title ?? film);
  }

  isOnOscarShortlist(cat: CategoryId, film: FilmId): boolean {
    return this.shortlists.get(cat)?.has(film) ?? false;
  }
}
