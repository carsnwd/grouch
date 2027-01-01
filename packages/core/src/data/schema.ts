import { z } from "zod";

export const filmIdSchema = z.string().min(1).brand<"FilmId">();
export const bodyIdSchema = z.string().min(1).brand<"BodyId">();
export const eventIdSchema = z
  .string()
  .regex(/\.(nominations|winners)$/)
  .brand<"EventId">();
export const festivalIdSchema = z.string().min(1).brand<"FestivalId">();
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
  event: eventIdSchema,
  cat: categoryIdSchema,
  type: z.enum(["win", "nom", "runner", "list"]),
  film: filmIdSchema,
  person: z.string().optional(),
  note: z.string().optional(),
});

export const seasonResultSchema = z.strictObject(
  resultSchema.pick({ type: true, film: true, person: true, note: true }).shape,
);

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

export const eventSchema = z.strictObject({
  id: eventIdSchema,
  kind: z.enum(["nominations", "winners"]),
  date: z.iso.date(),
  status: z.enum(["upcoming", "announced"]),
  weight: z.number().nonnegative(),
  snubs: z.boolean().optional(),
  cats: z.array(categoryIdSchema).min(1),
  note: z.string().optional(),
  calendarLabel: text.optional(),
});

export const bodySchema = z
  .strictObject({
    id: bodyIdSchema,
    name: text,
    short: text,
    tier,
    kind: z.enum(["critics", "industry", "festival", "target", "honors"]),
    uk: z.boolean().optional(),
    excludesDocs: z.boolean().optional(),
    note: z.string().optional(),
    events: z.array(eventSchema).min(1),
  })
  .transform((body) => ({
    ...body,
    events: body.events.map((event) => ({ ...event, body: body.id })),
  }));

export const categorySchema = z.strictObject({
  id: categoryIdSchema,
  label: text,
  person: z.boolean(),
  base: baseCategoryIdSchema.optional(),
});

export const festivalSchema = z.strictObject({
  id: festivalIdSchema,
  name: text,
  when: text,
  top: text,
  topFilm: z.union([z.literal(""), filmIdSchema]),
  body: bodyIdSchema.optional(),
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
