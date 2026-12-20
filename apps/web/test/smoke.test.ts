import { describe, expect, it } from "vitest";
import seasonData from "virtual:season-data";
import { services } from "../src/di/services";

describe("smoke", () => {
  it("loads real season data through the virtual module", () => {
    expect(seasonData.films.length).toBeGreaterThan(0);
    expect(seasonData.calendarExtras.length).toBeGreaterThan(0);
  });

  it("serves catalog data through the composed services", () => {
    const odyssey = seasonData.films.find(
      (film) => film.title === "The Odyssey",
    );
    expect(odyssey).toBeDefined();
    expect(odyssey && services.catalog.getFilm(odyssey.id)?.title).toBe(
      "The Odyssey",
    );
  });

  it("yields Oscar shortlist rows through the composed services", () => {
    const rows = services.results.all.filter(
      (row) => row.event === "oscars_sl.winners",
    );
    expect(rows).toHaveLength(30);
    const intl = rows.find((row) => row.cat === "intl");
    expect(intl).toBeDefined();
    expect(
      intl && services.results.isOnOscarShortlist(intl.cat, intl.film),
    ).toBe(true);
  });

  it("serves the YAML results through the composed services", () => {
    expect(services.results.all).toEqual(seasonData.results);
    expect(services.results.all).toContainEqual({
      event: "afca.winners",
      cat: "pic",
      type: "win",
      film: "ycse",
    });
  });
});
