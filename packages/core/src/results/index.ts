export { prototypeResults } from "./prototype";
import type { z } from "zod";
import type { CatalogService } from "../catalog";
import { bodyIdSchema, resultSchema } from "../data";
import type { BodyId, CategoryId, FilmId } from "../data";

export type Result = Readonly<z.infer<typeof resultSchema>>;
export type RType = Result["type"];

const OSCARS_SL = bodyIdSchema.parse("oscars_sl");

const NOM_SOURCES = new Map<BodyId, BodyId>([
  [bodyIdSchema.parse("cca_w"), bodyIdSchema.parse("cca")],
  [bodyIdSchema.parse("gg_w"), bodyIdSchema.parse("gg")],
  [bodyIdSchema.parse("spirit_w"), bodyIdSchema.parse("spirit")],
  [bodyIdSchema.parse("london_w"), bodyIdSchema.parse("london")],
]);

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

  /** Filter `effective` — the caller's result set (base, or base + scenario).
   *  Required on purpose: defaulting to `this.all` would silently drop
   *  scenario rows at call sites that forgot to pass them. */
  byBody(body: BodyId, effective: readonly Result[]): readonly Result[] {
    return effective.filter((r) => r.body === body);
  }

  byCategory(cat: CategoryId, effective: readonly Result[]): readonly Result[] {
    return effective.filter((r) => r.cat === cat);
  }

  byBodyCategory(
    body: BodyId,
    cat: CategoryId,
    effective: readonly Result[],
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

  /** Parse one untrusted row into a Result; throws ZodError on invalid data. */
  parse(value: unknown): Result {
    return resultSchema.parse(value);
  }

  /** Validate persisted rows (e.g. a stored scenario): returns the valid
   *  subset in order, [] for anything that isn't an array. */
  parseStored(value: unknown): readonly Result[] {
    if (!Array.isArray(value)) return [];
    const rows: Result[] = [];
    for (const row of value) {
      const parsed = resultSchema.safeParse(row);
      if (parsed.success) rows.push(parsed.data);
    }
    return rows;
  }

  /** Nomination results preceding a winner event (cca_w → cca, etc.), used to
   *  pre-populate What-If picks. Base rows only; [] when unmapped. */
  nominationsFor(body: BodyId): readonly Result[] {
    const source = NOM_SOURCES.get(body);
    return source ? this.byBody(source, this.all) : [];
  }
}
