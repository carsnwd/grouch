import { describe, expect, it } from "vitest";
import { createServices, prototypeCatalogData } from "../src";

const { catalog } = createServices({ data: prototypeCatalogData });

describe("CatalogService", () => {
  it.each([
    ["scr", "odyssey", "ascr"],
    ["scr", "debut", "oscr"],
    ["oscr", "odyssey", "ascr"],
    ["ascr", "debut", "oscr"],
    ["scr", "missing", "oscr"],
  ])("routes %s for %s to %s", (cat, film, expected) => {
    expect(catalog.baseCategory(cat, film)).toBe(expected);
  });

  it.each([
    ["pic_d", "pic"],
    ["pic_mc", "pic"],
    ["act_d", "act"],
    ["act_mc", "act"],
    ["actr_d", "actr"],
    ["actr_mc", "actr"],
    ["festival-special", "festival-special"],
  ])("maps %s to %s", (cat, expected) => {
    expect(catalog.baseCategory(cat, "odyssey")).toBe(expected);
  });

  it.each([
    ["pic", "Picture"],
    ["ascr", "Adapted Screenplay"],
    ["scr", "Screenplay"],
    ["cast", "Cast / Ensemble"],
    ["festival-special", "festival-special"],
  ])("labels %s as %s", (cat, expected) => {
    expect(catalog.categoryLabel(cat)).toBe(expected);
  });
});
