import type {
  BodyId,
  Cat,
  CategoryId,
  EventId,
  FestivalId,
  FilmId,
} from "../data";

export interface Film {
  readonly id: FilmId;
  readonly title: string;
  readonly dist?: string;
  readonly country?: string;
  readonly intl?: boolean;
  readonly doc?: boolean;
  readonly anim?: boolean;
  readonly brit?: boolean;
  readonly scr?: "o" | "a";
  readonly fest?: string;
}

export type Tier = "S" | "A" | "B" | "C" | "D";

export type Status = "announced" | "noms" | "upcoming";

export type EventKind = "nominations" | "winners";
export type EventStatus = "upcoming" | "announced";

export interface AwardEvent {
  readonly id: EventId;
  readonly body: BodyId;
  readonly kind: EventKind;
  readonly date: string;
  readonly status: EventStatus;
  readonly weight: number;
  /** Once announced, missing this field counts against eligible contenders. */
  readonly snubs?: boolean;
  readonly cats: readonly CategoryId[];
  readonly note?: string;
  /** Display override for calendar rows; defaults to the event label. */
  readonly calendarLabel?: string;
}

export interface Body {
  readonly id: BodyId;
  readonly name: string;
  readonly short: string;
  readonly tier: Tier;
  readonly kind: "critics" | "industry" | "festival" | "target" | "honors";
  readonly uk?: boolean;
  /** Documentaries can't compete in this body's feature or acting awards. */
  readonly excludesDocs?: boolean;
  readonly note?: string;
  readonly events: readonly AwardEvent[];
}

export interface Category {
  readonly id: CategoryId;
  readonly label: string;
  readonly person: boolean;
  readonly base?: Cat & CategoryId;
}

export interface Festival {
  readonly id: FestivalId;
  readonly name: string;
  readonly when: string;
  readonly top: string;
  readonly topFilm: FilmId | "";
  readonly body?: BodyId;
  readonly blurb: string;
}

export interface CatalogData {
  readonly films: readonly Film[];
  readonly bodies: readonly Body[];
  readonly categories: readonly Category[];
  readonly tiers: Readonly<Record<Tier, string>>;
  readonly festivals: readonly Festival[];
}
