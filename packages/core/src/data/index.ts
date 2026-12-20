import type { z } from "zod";
import type {
  baseCategoryIdSchema,
  bodyIdSchema,
  categoryIdSchema,
  eventIdSchema,
  festivalIdSchema,
  filmIdSchema,
  resultSchema,
} from "./schema";

export { baseCategoryIdSchema } from "./schema";
export type { SeasonData } from "./season-types";
export type FilmId = z.output<typeof filmIdSchema>;
export type BodyId = z.output<typeof bodyIdSchema>;
export type EventId = z.output<typeof eventIdSchema>;
export type FestivalId = z.output<typeof festivalIdSchema>;
export type CategoryId = z.output<typeof categoryIdSchema>;
export type Cat = z.input<typeof baseCategoryIdSchema>;
export type ParsedResult = z.output<typeof resultSchema>;

// Browser scenario rows still cross this boundary unvalidated.
export const legacyBodyId = (id: string): BodyId => id as BodyId;
export const legacyCategoryId = (id: string): CategoryId => id as CategoryId;
export const legacyBaseCategoryId = <T extends Cat>(id: T): T & CategoryId =>
  id as T & CategoryId;

export function tryParseResult(value: unknown): ParsedResult | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return;
  const { body, cat, type, film, person, note } = value as Record<
    string,
    unknown
  >;
  if (
    typeof body !== "string" ||
    !body ||
    typeof cat !== "string" ||
    !cat ||
    typeof film !== "string" ||
    !film ||
    (type !== "win" &&
      type !== "nom" &&
      type !== "runner" &&
      type !== "list") ||
    (person !== undefined && typeof person !== "string") ||
    (note !== undefined && typeof note !== "string")
  )
    return;
  return {
    body: legacyBodyId(body),
    cat: legacyCategoryId(cat),
    type,
    film: film as FilmId,
    ...("person" in value ? { person } : {}),
    ...("note" in value ? { note } : {}),
  };
}

export function parseResult(value: unknown): ParsedResult {
  const row = tryParseResult(value);
  if (!row) throw new TypeError("Invalid result row");
  return row;
}
