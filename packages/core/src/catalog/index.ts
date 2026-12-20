import { legacyBaseCategoryId } from "../data";
import type { BodyId, CategoryId, EventId, FilmId } from "../data";
import type {
  AwardEvent,
  Body,
  CatalogData,
  Category,
  Film,
  Status,
} from "./types";
export type {
  AwardEvent,
  Body,
  CatalogData,
  Category,
  EventKind,
  EventStatus,
  Festival,
  Film,
  Status,
  Tier,
} from "./types";

const SCR = legacyBaseCategoryId("scr");
const OSCR = legacyBaseCategoryId("oscr");
const ASCR = legacyBaseCategoryId("ascr");

export class CatalogService {
  readonly events: readonly AwardEvent[];
  private readonly filmIndex: ReadonlyMap<FilmId, Film>;
  private readonly bodyIndex: ReadonlyMap<BodyId, Body>;
  private readonly eventIndex: ReadonlyMap<EventId, AwardEvent>;
  private readonly categoryIndex: ReadonlyMap<CategoryId, Category>;

  constructor(private readonly data: CatalogData) {
    this.filmIndex = new Map(data.films.map((film) => [film.id, film]));
    this.bodyIndex = new Map(data.bodies.map((body) => [body.id, body]));
    this.events = data.bodies.flatMap((body) => body.events);
    this.eventIndex = new Map(this.events.map((event) => [event.id, event]));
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
  getEvent(id: EventId): AwardEvent | undefined {
    return this.eventIndex.get(id);
  }
  getCategory(id: CategoryId): Category | undefined {
    return this.categoryIndex.get(id);
  }

  /** Display status of a body, derived from its events: winners announced →
   *  "announced", else nominations announced → "noms", else "upcoming". */
  bodyStatus(body: Body): Status {
    if (
      body.events.some((e) => e.kind === "winners" && e.status === "announced")
    )
      return "announced";
    if (
      body.events.some(
        (e) => e.kind === "nominations" && e.status === "announced",
      )
    )
      return "noms";
    return "upcoming";
  }

  /** Long label for an event: the body name for single-announcement bodies,
   *  `body — kind` for paired or nomination-only events. Falls back to the
   *  event id when the owning body is unknown. */
  eventLabel(event: AwardEvent): string {
    const body = this.getBody(event.body);
    if (!body) return event.id;
    if (body.events.length === 1 && event.kind === "winners") return body.name;
    return `${body.name} — ${event.kind}`;
  }

  /** Short label for an event: the body short for single-announcement bodies,
   *  `body (N)` / `body (W)` otherwise. Falls back to the event id. */
  eventShortLabel(event: AwardEvent): string {
    const body = this.getBody(event.body);
    if (!body) return event.id;
    if (body.events.length === 1 && event.kind === "winners") return body.short;
    return `${body.short} (${event.kind === "nominations" ? "N" : "W"})`;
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
