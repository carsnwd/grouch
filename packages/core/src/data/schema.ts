import { z } from "zod";

export const filmIdSchema = z.string().min(1).brand<"FilmId">();
export const bodyIdSchema = z.string().min(1).brand<"BodyId">();
export const eventIdSchema = z.string().min(1).brand<"EventId">();
const baseCategorySchema = z.enum([
  "pic",
  "dir",
  "act",
  "actr",
  "sact",
  "sactr",
  "oscr",
  "ascr",
  "intl",
  "anim",
  "doc",
  "scr",
  "cast",
]);
export const baseCategoryIdSchema = baseCategorySchema.brand<"CategoryId">();
export const categoryIdSchema = z.string().min(1).brand<"CategoryId">();
export const resultSchema = z.object({
  body: bodyIdSchema,
  cat: categoryIdSchema,
  type: z.enum(["win", "nom", "runner", "list"]),
  film: filmIdSchema,
  person: z.string().optional(),
  note: z.string().optional(),
});

export const seasonResultSchema = z.strictObject({
  ...resultSchema.pick({ type: true, film: true, person: true, note: true })
    .shape,
  order: z.int().nonnegative().optional(),
});

export const resultFileSchema = z.strictObject({
  nominations: z.record(categoryIdSchema, z.unknown()).optional(),
  winners: z.record(categoryIdSchema, z.unknown()).optional(),
});

const text = z.string().min(1);
const tier = z.enum(["S", "A", "B", "C", "D"]);

export const filmSchema = z.strictObject({
  id: filmIdSchema,
  title: text,
  dist: z.string().optional(),
  country: z.string().optional(),
  intl: z.boolean().optional(),
  doc: z.boolean().optional(),
  anim: z.boolean().optional(),
  brit: z.boolean().optional(),
  scr: z.enum(["o", "a"]).optional(),
  fest: z.string().optional(),
});

export const bodySchema = z.strictObject({
  id: bodyIdSchema,
  name: text,
  short: text,
  tier,
  weight: z.number().nonnegative(),
  date: z.iso.date(),
  status: z.enum(["announced", "noms", "upcoming"]),
  kind: z.enum(["critics", "industry", "festival", "target", "honors"]),
  uk: z.boolean().optional(),
  cats: z.array(baseCategoryIdSchema).optional(),
  note: z.string().optional(),
});

export const categorySchema = z.strictObject({
  id: baseCategoryIdSchema,
  label: text,
  person: z.boolean(),
});

export const festivalSchema = z.strictObject({
  id: bodyIdSchema,
  name: text,
  when: text,
  top: text,
  topFilm: z.union([z.literal(""), filmIdSchema]),
  blurb: text,
});

export const calendarSchema = z.strictObject({
  date: z.iso.date(),
  label: text,
});

export const tiersSchema = z.record(tier, text);

export const shortlistBodySchema = z
  .literal("oscars_sl")
  .transform((value) => bodyIdSchema.parse(value));
