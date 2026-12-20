import type { BodyId, Cat, CategoryId, FestivalId, FilmId } from "../data";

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

export interface Body {
  readonly id: BodyId;
  readonly name: string;
  readonly short: string;
  readonly tier: Tier;
  readonly weight: number;
  readonly date: string;
  readonly status: Status;
  readonly kind: "critics" | "industry" | "festival" | "target" | "honors";
  readonly uk?: boolean;
  readonly cats: readonly CategoryId[];
  readonly note?: string;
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
