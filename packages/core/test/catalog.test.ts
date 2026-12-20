import { describe, expect, it } from "vitest";
import { createServices } from "../src";
import { categoryIdSchema, filmIdSchema } from "../src/data/schema";
import { seasonData } from "./season-fixture";

const { catalog } = createServices({
  data: seasonData,
  clock: { today: () => "2026-12-19" },
});

describe("CatalogService", () => {
  it.each([
    ["scr", "odyssey", "ascr"],
    ["scr", "debut", "oscr"],
    ["oscr", "odyssey", "ascr"],
    ["ascr", "debut", "oscr"],
    ["scr", "missing", "oscr"],
  ])("routes %s for %s to %s", (cat, film, expected) => {
    expect(
      catalog.baseCategory(
        categoryIdSchema.parse(cat),
        filmIdSchema.parse(film),
      ),
    ).toBe(expected);
  });

  it.each([
    ["pic_d", "pic"],
    ["pic_mc", "pic"],
    ["act_d", "act"],
    ["act_mc", "act"],
    ["actr_d", "actr"],
    ["actr_mc", "actr"],
    ["cast", "cast"],
    ["festival-special", "festival-special"],
  ])("maps %s to %s", (cat, expected) => {
    expect(
      catalog.baseCategory(
        categoryIdSchema.parse(cat),
        filmIdSchema.parse("odyssey"),
      ),
    ).toBe(expected);
  });

  it("routes screenplay to original when no film is given", () => {
    expect(catalog.baseCategory(categoryIdSchema.parse("scr"))).toBe("oscr");
  });

  it.each([
    ["pic", "Picture"],
    ["ascr", "Adapted Screenplay"],
    ["scr", "Screenplay"],
    ["cast", "Cast / Ensemble"],
    ["festival-special", "festival-special"],
  ])("labels %s as %s", (cat, expected) => {
    expect(catalog.categoryLabel(categoryIdSchema.parse(cat))).toBe(expected);
  });

  it.each([
    ["pic_d", "Picture — Drama"],
    ["act_mc", "Actor — Musical/Comedy"],
    ["pic", "Picture"],
    ["scr", "Screenplay"],
  ])("labels group %s as %s", (cat, expected) => {
    expect(catalog.categoryGroupLabel(categoryIdSchema.parse(cat))).toBe(
      expected,
    );
  });
});
