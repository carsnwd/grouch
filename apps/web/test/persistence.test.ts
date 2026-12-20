import {
  createServices,
  type EventId,
  LEGACY_EVENT_IDS,
  legacyBodyId,
  toEventId,
} from "@grouch/core";
import seasonData from "virtual:season-data";
import { describe, expect, it } from "vitest";
import { loadPersisted } from "../src/state/persistence";

const services = createServices({
  data: seasonData,
  clock: { today: () => "2026-12-19" },
});
const { catalog, results: resultsService, prediction } = services;

const PGA_NOMS = toEventId(legacyBodyId("pga"), "nominations");
const PGA_WINS = toEventId(legacyBodyId("pga"), "winners");

const legacyKeyFor = (event: EventId): string => {
  const entry = Object.entries(LEGACY_EVENT_IDS).find(([, v]) => v === event);
  if (!entry) throw new Error(`no legacy alias for ${event}`);
  return entry[0];
};

const load = (value: unknown) => loadPersisted(value, catalog, resultsService);

describe("loadPersisted", () => {
  it("maps legacy weight keys onto canonical events", () => {
    const loaded = load({
      weights: { [legacyKeyFor(PGA_NOMS)]: 2.5, [legacyKeyFor(PGA_WINS)]: 7 },
    });
    expect(loaded.weights[PGA_NOMS]).toBe(2.5);
    expect(loaded.weights[PGA_WINS]).toBe(7);
  });

  it("keeps canonical entries over legacy aliases regardless of order", () => {
    for (const weights of [
      { [PGA_NOMS]: 3, [legacyKeyFor(PGA_NOMS)]: 8 },
      { [legacyKeyFor(PGA_NOMS)]: 8, [PGA_NOMS]: 3 },
      { [legacyKeyFor(PGA_NOMS)]: 8, [PGA_NOMS]: 0 },
    ]) {
      expect(load({ weights }).weights[PGA_NOMS]).toBe(weights[PGA_NOMS]);
    }
  });

  it("drops unknown, negative, and non-numeric weight entries", () => {
    const loaded = load({
      weights: {
        [PGA_NOMS]: 4,
        bogus: 5,
        "bogus.winners": 5,
        constructor: 4,
        toString: 6,
        [PGA_WINS]: -1,
        nomValue: "high",
      },
      nomValue: 0.9,
      crossBlend: false,
    });
    expect(loaded.weights).toEqual({ [PGA_NOMS]: 4 });
    expect(loaded.nomValue).toBe(0.9);
    expect(loaded.crossBlend).toBe(false);
  });

  it("ignores corrupt top-level payloads", () => {
    for (const value of [null, 42, "x", [1, 2]]) {
      expect(load(value)).toEqual({ weights: {}, scenario: [] });
    }
    const loaded = load({ weights: [1], scenario: "nope", nomValue: "x" });
    expect(loaded.weights).toEqual({});
    expect(loaded.scenario).toEqual([]);
    expect(loaded.nomValue).toBeUndefined();
  });

  it("migrates a legacy Oscar winner lock that stays locked on reload", () => {
    const oscars = prediction.getTarget("oscars");
    const tcat = oscars.cats.find((c) => c.id === "pic");
    if (!tcat) throw new Error("Oscar Picture category missing");
    const { scenario } = load({
      scenario: [
        {
          body: legacyKeyFor(oscars.winEvent),
          cat: tcat.id,
          type: "win",
          film: "odyssey",
        },
      ],
    });
    expect(scenario).toEqual([
      { event: oscars.winEvent, cat: tcat.id, type: "win", film: "odyssey" },
    ]);
    const reloaded = load(JSON.parse(JSON.stringify({ scenario })));
    expect(reloaded.scenario).toEqual(scenario);
    const row = prediction
      .predict(
        "oscars",
        tcat,
        [...resultsService.all, ...reloaded.scenario],
        prediction.defaultSettings(),
      )
      .find((r) => r.key === "odyssey|");
    expect(row).toMatchObject({ locked: "win", nomP: 1, winP: 1 });
  });

  it("drops scenario rows with unknown bodies or events", () => {
    const loaded = load({
      scenario: [
        { body: "bogus", cat: "pic", type: "win", film: "ycse" },
        { event: "bogus.winners", cat: "pic", type: "win", film: "ycse" },
        { cat: "pic", type: "win", film: "ycse" },
        "junk",
      ],
    });
    expect(loaded.scenario).toEqual([]);
  });

  it("defaults PGA nomination and winner weights to 6 and 10", () => {
    const weights = prediction.defaultSettings().weights;
    expect(weights[PGA_NOMS]).toBe(6);
    expect(weights[PGA_WINS]).toBe(10);
    expect(weights[legacyKeyFor(PGA_NOMS) as EventId]).toBeUndefined();
  });
});
