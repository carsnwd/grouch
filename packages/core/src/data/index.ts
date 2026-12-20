import type { z } from "zod";
import type {
  baseCategoryIdSchema,
  bodyIdSchema,
  categoryIdSchema,
  eventIdSchema,
  filmIdSchema,
  resultSchema,
} from "./schema";

export type { SeasonData } from "./season-types";
export type FilmId = z.output<typeof filmIdSchema>;
export type BodyId = z.output<typeof bodyIdSchema>;
export type EventId = z.output<typeof eventIdSchema>;
export type CategoryId = z.output<typeof categoryIdSchema>;
export type Cat = z.input<typeof baseCategoryIdSchema>;
export type ParsedResult = z.output<typeof resultSchema>;

// Legacy TypeScript data and browser scenarios still cross this boundary until
// results migrate.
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

/** Split a grouped category id (e.g. Globes `pic_d`/`pic_mc`) into its base
 *  id and split suffix. The only place the suffix convention is decoded;
 *  branding stays inside this module. */
export const splitCategorySuffix = (
  id: CategoryId,
): { base: CategoryId; suffix: "d" | "mc" | null } => {
  if (id.endsWith("_d"))
    return { base: legacyCategoryId(id.slice(0, -2)), suffix: "d" };
  if (id.endsWith("_mc"))
    return { base: legacyCategoryId(id.slice(0, -3)), suffix: "mc" };
  return { base: id, suffix: null };
};
