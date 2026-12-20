export { buildPrototypeResults } from "./prototype";
import type { CatalogService } from "../catalog";
import { legacyBodyId, parseResult, tryParseResult } from "../data";
import type { BodyId, CategoryId, FilmId, ParsedResult } from "../data";

export type Result = Readonly<ParsedResult>;
export type RType = Result["type"];

const OSCARS_SL = legacyBodyId("oscars_sl");

const NOM_SOURCES = new Map<BodyId, BodyId>([
  [legacyBodyId("cca_w"), legacyBodyId("cca")],
  [legacyBodyId("gg_w"), legacyBodyId("gg")],
  [legacyBodyId("spirit_w"), legacyBodyId("spirit")],
  [legacyBodyId("london_w"), legacyBodyId("london")],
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

  /** Parse one untrusted row into a Result; throws on invalid data. */
  parse(value: unknown): Result {
    return parseResult(value);
  }

  /** Validate persisted rows (e.g. a stored scenario): returns the valid
   *  subset in order, [] for anything that isn't an array. */
  parseStored(value: unknown): readonly Result[] {
    if (!Array.isArray(value)) return [];
    const rows: Result[] = [];
    for (const row of value) {
      const parsed = tryParseResult(row);
      if (parsed) rows.push(parsed);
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
