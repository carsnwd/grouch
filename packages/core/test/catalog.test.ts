import { describe, expect, it } from "vitest";
import { createServices } from "../src";
import {
  bodyIdSchema,
  categoryIdSchema,
  eventIdSchema,
  filmIdSchema,
} from "../src/data/schema";
import { seasonData, unavailableStore } from "./season-fixture";

const { catalog } = createServices({
  data: seasonData,
  clock: { today: () => "2026-12-19" },
  store: unavailableStore,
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

  it("flattens nested events and indexes them by id", () => {
    expect(catalog.events).toHaveLength(51);
    const pgaNoms = catalog.getEvent(eventIdSchema.parse("pga.nominations"));
    expect(pgaNoms).toMatchObject({
      body: "pga",
      kind: "nominations",
      date: "2027-01-08",
      status: "upcoming",
      weight: 7,
    });
    // A body's events carry independent weights (PGA noms 6 vs winners 10).
    expect(catalog.getEvent(eventIdSchema.parse("pga.winners"))?.weight).toBe(
      10,
    );
    expect(
      catalog.getEvent(eventIdSchema.parse("pga.nominations.winners")),
    ).toBeUndefined();
  });

  it("derives body status from its events", () => {
    const status = (id: string) => {
      const body = catalog.getBody(bodyIdSchema.parse(id));
      if (!body) throw new Error(`missing body ${id}`);
      return catalog.bodyStatus(body);
    };
    expect(status("nyfcc")).toBe("announced");
    expect(status("cca")).toBe("noms");
    expect(status("gg")).toBe("noms");
    expect(status("sag")).toBe("upcoming");
    expect(status("oscars_sl")).toBe("announced");
  });

  const mustEvent = (id: string) => {
    const event = catalog.getEvent(eventIdSchema.parse(id));
    if (!event) throw new Error(`missing event ${id}`);
    return event;
  };

  it("labels single-announcement events with the body name and short", () => {
    const nyfcc = mustEvent("nyfcc.winners");
    expect(catalog.eventLabel(nyfcc)).toBe("New York Film Critics Circle");
    expect(catalog.eventShortLabel(nyfcc)).toBe("NYFCC");
    const sl = mustEvent("oscars_sl.winners");
    expect(catalog.eventLabel(sl)).toBe("Oscar Shortlists");
    expect(catalog.eventShortLabel(sl)).toBe("Shortlist");
  });

  it("labels paired events with a kind suffix", () => {
    const sagNoms = mustEvent("sag.nominations");
    expect(catalog.eventLabel(sagNoms)).toBe(
      "Actor Awards (SAG) — nominations",
    );
    expect(catalog.eventShortLabel(sagNoms)).toBe("Actor Awards (N)");
    const pgaWin = mustEvent("pga.winners");
    expect(catalog.eventLabel(pgaWin)).toBe("Producers Guild — winners");
    expect(catalog.eventShortLabel(pgaWin)).toBe("PGA (W)");
    const ccaNoms = mustEvent("cca.nominations");
    expect(catalog.eventLabel(ccaNoms)).toBe(
      "Critics Choice Awards — nominations",
    );
    expect(catalog.eventShortLabel(ccaNoms)).toBe("CCA (N)");
  });
});
