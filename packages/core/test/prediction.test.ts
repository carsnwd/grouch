import { describe, expect, it } from "vitest";
import { nominationCurve } from "../src/prediction/model";
import { createServices } from "../src";
import { filmIdSchema, resultSchema } from "../src/data/schema";
import { seasonData, unavailableStore } from "./season-fixture";
import type { Result, TargetCat } from "../src";
import { SCENARIO_RESULTS } from "./scenario-fixture";

const { catalog, prediction, results } = createServices({
  data: seasonData,
  clock: { today: () => "2026-12-19" },
  store: unavailableStore,
});

const defaults = prediction.defaultSettings();
const precursorLocks = [
  { event: "cca.winners", cat: "pic", type: "win", film: "odyssey" },
  {
    event: "dga.nominations",
    cat: "dir",
    type: "nom",
    film: "odyssey",
    person: "Christopher Nolan",
  },
  {
    event: "dga.winners",
    cat: "dir",
    type: "win",
    film: "whn",
    person: "Martin McDonagh",
  },
  { event: "pga.nominations", cat: "pic", type: "nom", film: "odyssey" },
  { event: "pga.winners", cat: "pic", type: "win", film: "whn" },
  { event: "wga.nominations", cat: "oscr", type: "nom", film: "whn" },
  { event: "wga.winners", cat: "oscr", type: "win", film: "artificial" },
].map((row) => resultSchema.parse(row));
const effective = [...results.all, ...SCENARIO_RESULTS, ...precursorLocks];

const isPersonOf = (tc: TargetCat) =>
  catalog.categories.find((c) => c.id === tc.base)?.person;
const toKey = (tc: TargetCat) => (r: Result) =>
  results.keyOf(r.film, isPersonOf(tc) ? r.person : undefined);

const variants = [
  { name: "defaults", rows: results.all },
  { name: "scenario", rows: effective },
];

describe("predict() invariants", () => {
  for (const v of variants) {
    describe(v.name, () => {
      for (const target of prediction.targets) {
        for (const tc of target.cats) {
          const preds = prediction.predict(target.id, tc, v.rows, defaults);
          const lockNoms =
            target.nomEvent && !tc.fixedFrom
              ? results.byEventCategory(target.nomEvent, tc.id, v.rows)
              : [];
          const lockNomKeys = new Set(lockNoms.map(toKey(tc)));
          const winRow = results
            .byEventCategory(target.winEvent, tc.id, v.rows)
            .find((r) => r.type === "win");
          const lockWinKey = winRow ? toKey(tc)(winRow) : undefined;

          it(`${v.name} ${target.id}.${tc.id}: win probabilities sum to 1`, () => {
            if (["cca", "dga", "pga", "wga"].includes(target.id))
              expect(preds.length).toBeGreaterThan(0);
            if (!preds.length) return;
            const sum = preds.reduce((a, p) => a + p.winP, 0);
            expect(Math.abs(sum - 1)).toBeLessThanOrEqual(1e-9);
          });

          it(`${v.name} ${target.id}.${tc.id}: fixed/locked behavior`, () => {
            if (tc.fixedFrom) {
              const field = results.byEventCategory(
                tc.fixedFrom,
                tc.id,
                v.rows,
              );
              expect(new Set(preds.map((p) => p.key))).toEqual(
                new Set(field.map(toKey(tc))),
              );
              for (const p of preds) {
                expect(p.fixed).toBe(true);
                expect(p.nomP).toBe(1);
              }
            }
            for (const key of lockNomKeys) {
              expect(preds.find((p) => p.key === key)).toMatchObject({
                locked: key === lockWinKey ? "win" : "nom",
                nomP: 1,
              });
            }
            if (lockWinKey) {
              expect(preds.find((p) => p.key === lockWinKey)).toMatchObject({
                locked: "win",
                nomP: 1,
                winP: 1,
              });
              for (const p of preds)
                if (p.key !== lockWinKey) expect(p.winP).toBe(0);
            }
          });

          it(`${v.name} ${target.id}.${tc.id}: nomination sum`, () => {
            if (tc.fixedFrom) return;
            const locked = new Set(lockNomKeys);
            if (lockWinKey) locked.add(lockWinKey);
            const lockedCount = preds.filter((p) => locked.has(p.key)).length;
            const full = lockNoms.length >= tc.slots;
            if (full) {
              for (const p of preds) {
                expect(p.nomP).toBe(locked.has(p.key) ? 1 : 0);
              }
              return;
            }
            const expected = Math.min(tc.slots, preds.length);
            const cappedCount = preds.filter((p) => p.nomP === 0.99).length;
            const sum = preds.reduce((a, p) => a + p.nomP, 0);
            const want = Math.max(
              0,
              Math.min(tc.slots, preds.length) - lockedCount,
            );
            const free = preds.filter((p) => !locked.has(p.key));
            if (free.length <= want) {
              // Undersubscribed legacy rule: capped .97 fallback, no bisection.
              for (const p of free) expect(p.nomP).toBeLessThanOrEqual(0.97);
              expect(sum).toBeLessThanOrEqual(expected + 1e-3);
              return;
            }
            expect(sum).toBeLessThanOrEqual(expected + 1e-3);
            expect(sum).toBeGreaterThanOrEqual(
              expected - cappedCount * 0.01 - 1e-3,
            );
          });
        }
      }
    });
  }
});

describe("eligibility", () => {
  const oscars = prediction.getTarget("oscars");
  const sag = prediction.getTarget("sag");

  for (const v of variants) {
    it(`oscars intl/doc contenders are all on the shortlist (${v.name})`, () => {
      for (const tc of oscars.cats) {
        if (tc.id !== "intl" && tc.id !== "doc") continue;
        for (const p of prediction.predict("oscars", tc, v.rows, defaults)) {
          expect(results.isOnOscarShortlist(tc.base, p.film)).toBe(true);
        }
      }
    });

    it(`sag cast excludes documentaries and animation (${v.name})`, () => {
      const cast = sag.cats.find((c) => c.id === "cast");
      if (!cast) throw new Error("sag cast category missing");
      for (const p of prediction.predict("sag", cast, v.rows, defaults)) {
        const f = catalog.getFilm(p.film);
        expect(f?.doc ?? false).toBe(false);
        expect(f?.anim ?? false).toBe(false);
      }
    });

    for (const id of ["sag", "dga"] as const) {
      it(`${id} has no documentary contenders (${v.name})`, () => {
        for (const tc of prediction.getTarget(id).cats) {
          const preds = prediction.predict(id, tc, v.rows, defaults);
          expect(preds.length).toBeGreaterThan(0);
          for (const p of preds)
            expect(catalog.getFilm(p.film)?.doc ?? false).toBe(false);
        }
      });
    }
  }

  it("scores a documentary nominated for Critics Choice Picture", () => {
    const pic = prediction.getTarget("cca").cats.find((c) => c.id === "pic");
    if (!pic) throw new Error("cca pic category missing");
    const ycse = prediction
      .predict("cca", pic, results.all, defaults)
      .find((p) => p.film === "ycse");
    expect(ycse?.score).toBeGreaterThan(0);
  });
});

describe("nominationCurve", () => {
  it("bisects the threshold so the curve sums to the open slots", () => {
    const curve = nominationCurve([10, 5, 2, 1, 0], 3, 10, 0.8);
    const sum = curve.reduce((a, x) => a + x, 0);
    expect(Math.abs(sum - 3)).toBeLessThanOrEqual(1e-3);
  });
});

describe("PredictionService memoization", () => {
  const oscars = prediction.getTarget("oscars");
  const pic = oscars.cats[0];

  it("returns the same array for identical input identities", () => {
    const first = prediction.predict("oscars", pic, results.all, defaults);
    expect(prediction.predict("oscars", pic, results.all, defaults)).toBe(
      first,
    );
    expect(
      prediction.predict("oscars", pic, [...results.all], defaults),
    ).not.toBe(first);
    expect(
      prediction.predict("oscars", pic, results.all, {
        ...defaults,
      }),
    ).not.toBe(first);
  });

  it("topPredictions does not mutate the cached predict order", () => {
    const first = prediction.predict("oscars", pic, results.all, defaults);
    const before = [...first];
    prediction.topPredictions("oscars", pic, results.all, defaults);
    expect([
      ...prediction.predict("oscars", pic, results.all, defaults),
    ]).toEqual(before);
  });

  it("memoizes filmTotals by input identity", () => {
    const first = prediction.filmTotals(results.all, defaults);
    expect(prediction.filmTotals(results.all, defaults)).toBe(first);
    expect(prediction.filmTotals([...results.all], defaults)).not.toBe(first);
    expect(prediction.filmTotals(results.all, { ...defaults })).not.toBe(first);
  });
});

describe("filmTotals film-id safety", () => {
  it("handles film ids that collide with object prototype keys", () => {
    const film = {
      ...seasonData.films[0],
      id: filmIdSchema.parse("constructor"),
    };
    const body = seasonData.bodies[0];
    const svc = createServices({
      data: { ...seasonData, films: [film] },
      clock: { today: () => "2026-12-19" },
      store: unavailableStore,
    }).prediction;
    const event = body.events[0];
    const totals = svc.filmTotals(
      [
        resultSchema.parse({
          event: event.id,
          cat: "pic",
          type: "win",
          film: film.id,
        }),
      ],
      svc.defaultSettings(),
    );
    expect(totals).toMatchObject([
      {
        film: film.id,
        wins: 1,
        score: event.weight,
        timeline: [{ date: event.date, score: event.weight }],
      },
    ]);
  });
});

describe("topPredictions", () => {
  const oscars = prediction.getTarget("oscars");
  const pic = oscars.cats[0];

  it("sorts by nomP descending, ties by winP descending, capped at limit", () => {
    const top = prediction.topPredictions(
      "oscars",
      pic,
      results.all,
      defaults,
      5,
    );
    expect(top).toHaveLength(5);
    for (let i = 1; i < top.length; i++) {
      expect(top[i].nomP).toBeLessThanOrEqual(top[i - 1].nomP);
      if (top[i].nomP === top[i - 1].nomP) {
        expect(top[i].winP).toBeLessThanOrEqual(top[i - 1].winP);
      }
    }
    const expected = [
      ...prediction.predict("oscars", pic, results.all, defaults),
    ]
      .sort((a, b) => b.nomP - a.nomP || b.winP - a.winP)
      .slice(0, 5);
    expect(top).toEqual(expected);
  });

  it("defaults to 12 contenders", () => {
    expect(
      prediction.topPredictions("oscars", pic, results.all, defaults),
    ).toHaveLength(12);
  });
});

describe("precursor targets", () => {
  const cases = [
    [
      "cca",
      [
        ["pic", 10],
        ["dir", 6],
        ["act", 6],
        ["actr", 5],
        ["sact", 6],
        ["sactr", 6],
        ["oscr", 6],
        ["ascr", 6],
        ["anim", 6],
        ["intl", 6],
      ],
    ],
    ["dga", [["dir", 5]]],
    [
      "pga",
      [
        ["pic", 10],
        ["anim", 5],
        ["doc", 5],
      ],
    ],
    [
      "wga",
      [
        ["oscr", 5],
        ["ascr", 5],
      ],
    ],
  ] as const;
  for (const [id, cats] of cases) {
    it(`${id} exposes its modeled categories and event references`, () => {
      const target = prediction.getTarget(id);
      expect(target.cats.map((cat) => [cat.id, cat.slots])).toEqual(cats);
      expect(target.nomEvent).toBe(`${id}.nominations`);
      expect(target.winEvent).toBe(`${id}.winners`);
      for (const cat of target.cats) {
        expect(cat.fixedFrom).toBe(id === "cca" ? target.nomEvent : undefined);
      }
    });
    it(`${id} uses own results for fields and locks, never for scoring`, () => {
      const target = prediction.getTarget(id);
      const weights = {
        ...defaults.weights,
        [`${id}.nominations`]: 1000,
        [`${id}.winners`]: 1000,
      };
      for (const cat of target.cats) {
        const baseline = prediction.predict(id, cat, effective, defaults);
        expect(
          prediction.predict(id, cat, effective, { ...defaults, weights }),
        ).toEqual(baseline);
        for (const contender of baseline) {
          expect(
            contender.sources.some((source) =>
              source.event.startsWith(`${id}.`),
            ),
          ).toBe(false);
        }
      }
    });
  }
});
