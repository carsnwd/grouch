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
export type FilmId = z.infer<typeof filmIdSchema>;
export type BodyId = z.infer<typeof bodyIdSchema>;
export type EventId = z.infer<typeof eventIdSchema>;
export type CategoryId = z.infer<typeof categoryIdSchema>;
export type Cat = z.input<typeof baseCategorySchema>;

/** Split a grouped category id (e.g. Globes `pic_d`/`pic_mc`) into its base
 *  id and split suffix. The only place the suffix convention is decoded;
 *  branding stays inside this module. */
export const splitCategorySuffix = (
  id: CategoryId,
): { base: CategoryId; suffix: "d" | "mc" | null } => {
  if (id.endsWith("_d"))
    return { base: categoryIdSchema.parse(id.slice(0, -2)), suffix: "d" };
  if (id.endsWith("_mc"))
    return { base: categoryIdSchema.parse(id.slice(0, -3)), suffix: "mc" };
  return { base: id, suffix: null };
};
