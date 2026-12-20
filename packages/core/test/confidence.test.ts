import { describe, expect, it } from "vitest";
import {
  CONFIDENCE_CONFIG,
  createServices,
  type KeyValueStore,
  legacyEventId,
  type Result,
  type SeasonData,
  type Services,
  type TargetCat,
} from "../src";
import {
  bodySchema,
  categorySchema,
  filmSchema,
  resultSchema,
} from "../src/data/schema";
import { prepareDraw } from "../src/prediction/confidence";
import { predict as predictModel } from "../src/prediction/model";
import { seasonData } from "./season-fixture";

const CLOCK = { today: () => "2026-12-19" };

const row = (r: {
  event: string;
  cat: string;
  type: "win" | "nom" | "runner" | "list";
  film: string;
  person?: string;
}): Result => resultSchema.parse(r);

/** Narrow synthetic season: one announced relevant event (weight 2), one
 *  upcoming relevant event declaring the `pic_d` alias (weight 3), one
 *  irrelevant heavyweight event, screenplay-declaring events for the
 *  structural-match cases, and target bodies whose own events are always
 *  excluded. */
const data: SeasonData = {
  films: [
    { id: "fa", title: "Film A" },
    { id: "fb", title: "Film B" },
    { id: "fc", title: "Film C" },
    { id: "fd", title: "Film D", scr: "a" },
  ].map((f) => filmSchema.parse(f)),
  bodies: [
    {
      id: "oscar",
      name: "Academy Awards",
      short: "Oscars",
      tier: "S",
      kind: "target",
      events: [
        {
          id: "oscar.nominations",
          kind: "nominations",
          date: "2026-01-21",
          status: "upcoming",
          weight: 8,
          cats: ["pic", "dir", "oscr", "ascr", "intl", "doc"],
        },
        {
          id: "oscar.winners",
          kind: "winners",
          date: "2026-03-14",
          status: "upcoming",
          weight: 10,
          cats: ["pic", "dir", "oscr", "ascr", "intl", "doc"],
        },
      ],
    },
    {
      id: "critica",
      name: "Critics A",
      short: "CA",
      tier: "B",
      kind: "critics",
      events: [
        {
          id: "critica.winners",
          kind: "winners",
          date: "2026-01-05",
          status: "announced",
          weight: 2,
          cats: ["pic", "dir", "oscr"],
        },
      ],
    },
    {
      id: "criticb",
      name: "Critics B",
      short: "CB",
      tier: "B",
      kind: "critics",
      events: [
        {
          id: "criticb.winners",
          kind: "winners",
          date: "2026-02-01",
          status: "upcoming",
          weight: 3,
          cats: ["pic_d"],
        },
      ],
    },
    {
      id: "criticc",
      name: "Critics C",
      short: "CC",
      tier: "D",
      kind: "critics",
      events: [
        {
          id: "criticc.winners",
          kind: "winners",
          date: "2026-02-02",
          status: "upcoming",
          weight: 100,
          cats: ["doc"],
        },
      ],
    },
    {
      id: "criticd",
      name: "Critics D",
      short: "CD",
      tier: "D",
      kind: "critics",
      events: [
        {
          id: "criticd.winners",
          kind: "winners",
          date: "2026-02-03",
          status: "upcoming",
          weight: 5,
          cats: ["ascr"],
        },
      ],
    },
    {
      id: "guildscr",
      name: "Screenplay Guild",
      short: "SG",
      tier: "S",
      kind: "industry",
      events: [
        {
          id: "guildscr.winners",
          kind: "winners",
          date: "2026-02-10",
          status: "upcoming",
          weight: 4,
          cats: ["scr"],
        },
      ],
    },
  ].map((b) => bodySchema.parse(b)),
  categories: [
    { id: "pic", label: "Picture", person: false },
    { id: "dir", label: "Director", person: true },
    { id: "act", label: "Actor", person: true },
    { id: "actr", label: "Actress", person: true },
    { id: "sact", label: "Supporting Actor", person: true },
    { id: "sactr", label: "Supporting Actress", person: true },
    { id: "oscr", label: "Original Screenplay", person: false },
    { id: "ascr", label: "Adapted Screenplay", person: false },
    { id: "scr", label: "Screenplay", person: false },
    { id: "cast", label: "Cast / Ensemble", person: false },
    { id: "intl", label: "International Feature", person: false },
    { id: "anim", label: "Animated Feature", person: false },
    { id: "doc", label: "Documentary Feature", person: false },
    {
      id: "pic_d",
      label: "Picture — Drama",
      person: false,
      base: "pic",
    },
    {
      id: "pic_mc",
      label: "Picture — Musical/Comedy",
      person: false,
      base: "pic",
    },
  ].map((c) => categorySchema.parse(c)),
  tiers: { S: "", A: "", B: "", C: "", D: "" },
  festivals: [],
  calendarExtras: [],
  shortlistResults: [],
  results: [
    row({ event: "critica.winners", cat: "pic", type: "win", film: "fa" }),
    row({ event: "critica.winners", cat: "pic", type: "nom", film: "fb" }),
    row({ event: "critica.winners", cat: "pic", type: "nom", film: "fc" }),
    row({
      event: "critica.winners",
      cat: "dir",
      type: "win",
      film: "fa",
      person: "Dir A",
    }),
  ],
};

const noopStore: KeyValueStore = { get: () => null, set: () => {} };

const make = (
  results: readonly Result[] = data.results,
  store: KeyValueStore = noopStore,
): Services =>
  createServices({
    data: { ...data, results },
    clock: CLOCK,
    store,
  });

const cat = (
  svc: Pick<Services, "prediction">,
  target: "oscars" | "gg" | "bafta" | "sag" | "cca" | "dga" | "pga" | "wga",
  id: string,
): TargetCat => {
  const tc = svc.prediction.getTarget(target).cats.find((c) => c.id === id);
  if (!tc) throw new Error(`missing ${target}.${id}`);
  return tc;
};

describe("evidence coverage", () => {
  it("weights announced vs upcoming evidence and excludes own/irrelevant", () => {
    const { prediction, results } = make();
    const pic = cat({ prediction }, "oscars", "pic");
    const cov = prediction.coverage(
      "oscars",
      pic,
      results.all,
      prediction.defaultSettings(),
    );
    // Announced critica (2) + upcoming criticb alias pic_d (3); the
    // weight-100 doc event and oscar's own events do not count.
    expect(cov.scheduledWeight).toBe(5);
    expect(cov.reportedWeight).toBe(2);
    expect(cov.real).toBeCloseTo(0.4, 10);
    expect(cov.withSimulated).toBeCloseTo(0.4, 10);
    expect(cov.pending.map((e) => e.id)).toEqual(["criticb.winners"]);
  });

  it("scenario rows lift withSimulated without touching real or pending", () => {
    const { prediction, results } = make();
    const pic = cat({ prediction }, "oscars", "pic");
    const s = prediction.defaultSettings();
    const effective = [
      ...results.all,
      row({
        event: "criticb.winners",
        cat: "pic_d",
        type: "nom",
        film: "fa",
      }),
    ];
    const cov = prediction.coverage("oscars", pic, effective, s);
    expect(cov.real).toBeCloseTo(0.4, 10);
    expect(cov.withSimulated).toBe(1);
    expect(cov.pending.map((e) => e.id)).toEqual(["criticb.winners"]);
  });

  it("reaches exactly 1 once a real row lands for the pending event", () => {
    const injected = make([
      ...data.results,
      row({
        event: "criticb.winners",
        cat: "pic_d",
        type: "nom",
        film: "fa",
      }),
    ]);
    const cov = injected.prediction.coverage(
      "oscars",
      cat(injected, "oscars", "pic"),
      injected.results.all,
      injected.prediction.defaultSettings(),
    );
    expect(cov.real).toBe(1);
    expect(cov.pending).toEqual([]);
  });

  it("reports 0 when no event declares the category", () => {
    const { prediction, results } = make();
    const intl = cat({ prediction }, "oscars", "intl");
    const cov = prediction.coverage(
      "oscars",
      intl,
      results.all,
      prediction.defaultSettings(),
    );
    expect(cov.scheduledWeight).toBe(0);
    expect(cov.real).toBe(0);
    expect(cov.withSimulated).toBe(0);
    expect(cov.pending).toEqual([]);
  });

  it("matches screenplay declarations structurally", () => {
    const { prediction, results } = make();
    const s = prediction.defaultSettings();
    // oscr: announced critica (oscr, 2) + upcoming guildscr (scr→either, 4).
    const oscr = prediction.coverage(
      "oscars",
      cat({ prediction }, "oscars", "oscr"),
      results.all,
      s,
    );
    expect(oscr.scheduledWeight).toBe(6);
    expect(oscr.reportedWeight).toBe(2);
    // ascr: guildscr (4) + criticd (ascr, 5); explicit oscr does not count.
    const ascr = prediction.coverage(
      "oscars",
      cat({ prediction }, "oscars", "ascr"),
      results.all,
      s,
    );
    expect(ascr.scheduledWeight).toBe(9);
    expect(ascr.reportedWeight).toBe(0);
    // The Globes' combined screenplay accepts all three declarations —
    // including the upcoming Oscar events, which are not the gg target's
    // own: 2 + 4 + 5 + 8 + 10.
    const ggScr = prediction.coverage(
      "gg",
      cat({ prediction }, "gg", "scr"),
      results.all,
      s,
    );
    expect(ggScr.scheduledWeight).toBe(29);
    expect(ggScr.reportedWeight).toBe(2);
  });

  it("matches screenplay rows by the film-aware base", () => {
    const injected = make([
      ...data.results,
      row({
        event: "guildscr.winners",
        cat: "scr",
        type: "nom",
        film: "fd",
      }),
    ]);
    const s = injected.prediction.defaultSettings();
    // fd is adapted: the combined scr row reports ascr and gg's scr,
    // never oscr.
    const ascr = injected.prediction.coverage(
      "oscars",
      cat(injected, "oscars", "ascr"),
      injected.results.all,
      s,
    );
    expect(ascr.reportedWeight).toBe(4);
    const oscr = injected.prediction.coverage(
      "oscars",
      cat(injected, "oscars", "oscr"),
      injected.results.all,
      s,
    );
    expect(oscr.reportedWeight).toBe(2);
    const ggScr = injected.prediction.coverage(
      "gg",
      cat(injected, "gg", "scr"),
      injected.results.all,
      s,
    );
    expect(ggScr.reportedWeight).toBe(6);
  });

  it("responds to current settings weights", () => {
    const { prediction, results } = make();
    const pic = cat({ prediction }, "oscars", "pic");
    const s = {
      ...prediction.defaultSettings(),
      weights: {
        ...prediction.defaultSettings().weights,
        [legacyEventId("criticb.winners")]: 7,
      },
    };
    const cov = prediction.coverage("oscars", pic, results.all, s);
    expect(cov.scheduledWeight).toBe(9);
    expect(cov.real).toBeCloseTo(2 / 9, 10);
    const zeroed = prediction.coverage("oscars", pic, results.all, {
      ...s,
      weights: { ...s.weights, [legacyEventId("criticb.winners")]: 0 },
    });
    expect(zeroed.real).toBe(1);
  });

  it("aggregates season coverage across target categories", () => {
    const { prediction } = make();
    const s = prediction.defaultSettings();
    const total = prediction.seasonCoverage("oscars", s);
    expect(total).toBeGreaterThanOrEqual(0);
    expect(total).toBeLessThanOrEqual(1);
    // Manually: pic 2/5, dir 2/2, oscr 2/6, ascr 0/9, doc 0/100; the four
    // acting bases plus intl/anim schedule nothing.
    expect(total).toBeCloseTo(6 / 122, 10);
  });
});

describe("probability tempering", () => {
  const picCat = (svc: Pick<Services, "prediction">) =>
    cat(svc, "oscars", "pic");
  const temperedSettings = (svc: Pick<Services, "prediction">) =>
    svc.prediction.defaultSettings();
  const untemperedSettings = (svc: Pick<Services, "prediction">) => ({
    ...svc.prediction.defaultSettings(),
    temperProbabilities: false,
  });

  it("is identical at full coverage", () => {
    const injected = make([
      ...data.results,
      row({
        event: "criticb.winners",
        cat: "pic_d",
        type: "nom",
        film: "fa",
      }),
    ]);
    const pic = picCat(injected);
    const tempered = injected.prediction.predict(
      "oscars",
      pic,
      injected.results.all,
      temperedSettings(injected),
    );
    const raw = injected.prediction.predict(
      "oscars",
      pic,
      injected.results.all,
      untemperedSettings(injected),
    );
    expect(tempered).toEqual(raw);
  });

  it("flattens partial-coverage fields while staying normalized", () => {
    const { prediction, results } = make();
    const pic = cat({ prediction }, "oscars", "pic");
    const tempered = prediction.predict(
      "oscars",
      pic,
      results.all,
      temperedSettings({ prediction }),
    );
    const raw = prediction.predict(
      "oscars",
      pic,
      results.all,
      untemperedSettings({ prediction }),
    );
    for (const preds of [tempered, raw]) {
      expect(
        Math.abs(preds.reduce((a, p) => a + p.winP, 0) - 1),
      ).toBeLessThanOrEqual(1e-9);
    }
    // The underfilled fallback shrinks ratios about their mean: the top
    // nomination probability drops, the weakest one rises.
    expect(Math.max(...tempered.map((p) => p.nomP))).toBeLessThan(
      Math.max(...raw.map((p) => p.nomP)),
    );
    expect(Math.min(...tempered.map((p) => p.nomP))).toBeGreaterThan(
      Math.min(...raw.map((p) => p.nomP)),
    );
    const leaderT = [...tempered].sort((a, b) => b.winP - a.winP);
    const leaderR = [...raw].sort((a, b) => b.winP - a.winP);
    expect(leaderT[0].key).toBe(leaderR[0].key);
    expect(leaderT[0].winP).toBeLessThan(leaderR[0].winP);
    const gapT = leaderT[0].winP - (leaderT[1]?.winP ?? 0);
    const gapR = leaderR[0].winP - (leaderR[1]?.winP ?? 0);
    expect(gapT).toBeLessThan(gapR);
  });

  it("keeps the real-evidence temperature when a What-If pick adds coverage", () => {
    const { catalog, prediction, results, scenario } = make();
    const s = temperedSettings({ prediction });
    const target = prediction.getTarget("oscars");
    const pic = picCat({ prediction });
    const deps = { catalog, resultsService: results };
    const before = prediction.coverage(target.id, pic, results.all, s);
    const { coverageFloor } = CONFIDENCE_CONFIG;
    // Hold the factor computed from the baseline real coverage constant in
    // the reference model.
    const factor = coverageFloor + (1 - coverageFloor) * before.real;
    const baseline = prediction.predict(target.id, pic, results.all, s);
    expect(baseline).toEqual(
      predictModel(deps, target, pic, results.all, s, factor),
    );
    scenario.add(
      row({ event: "criticb.winners", cat: "pic_d", type: "win", film: "fa" }),
    );
    const effective = scenario.effectiveResults();
    const after = prediction.coverage(target.id, pic, effective, s);
    expect(after.real).toBe(before.real);
    expect(after.withSimulated).toBe(1);
    const tempered = prediction.predict(target.id, pic, effective, s);
    const raw = prediction.predict(
      target.id,
      pic,
      effective,
      untemperedSettings({ prediction }),
    );
    expect(tempered).toEqual(
      predictModel(deps, target, pic, effective, s, factor),
    );
    expect(tempered[0].winP).toBeGreaterThan(baseline[0].winP);
    expect(tempered[0].winP).toBeLessThan(raw[0].winP);
  });
});

describe("stability draw scores", () => {
  it.each([true, false])(
    "rebuilds every central score with cross-category lift %s",
    (crossBlend) => {
      const { catalog, results, prediction } = createServices({
        data: seasonData,
        clock: CLOCK,
        store: noopStore,
      });
      const s = { ...prediction.defaultSettings(), crossBlend };
      const deps = { catalog, resultsService: results };
      for (const target of prediction.targets) {
        for (const tc of target.cats) {
          const central = prediction.predict(target.id, tc, results.all, s);
          const prepared = prepareDraw(deps, target, tc, results.all, s);
          const scope = `${target.id}.${tc.id}`;
          expect(prepared.keys, scope).toEqual(central.map((p) => p.key));
          central.forEach(({ key, score }, i) => {
            const rebuilt = prepared.sparse[i].reduce(
              (sum, [, contribution]) => sum + contribution,
              prepared.intercepts[i],
            );
            expect(rebuilt, `${scope}:${key}`).toBeCloseTo(score, 10);
          });
        }
      }
    },
  );
});

describe("prediction confidence", () => {
  it("is deterministic for a seed across independent services", () => {
    const a = make();
    const b = make();
    const picA = cat(a, "oscars", "pic");
    const picB = cat(b, "oscars", "pic");
    const sA = a.prediction.defaultSettings();
    const sB = b.prediction.defaultSettings();
    expect(a.prediction.confidence("oscars", picA, a.results.all, sA)).toEqual(
      b.prediction.confidence("oscars", picB, b.results.all, sB),
    );
  });

  it("varies with seed and sigma", () => {
    const { prediction, results } = make();
    const pic = cat({ prediction }, "oscars", "pic");
    const s = prediction.defaultSettings();
    const base = prediction.confidence("oscars", pic, results.all, s);
    const otherSeed = prediction.confidence(
      "oscars",
      pic,
      results.all,
      s,
      CONFIDENCE_CONFIG.seed + 1,
    );
    expect(otherSeed).not.toEqual(base);
    const otherSigma = prediction.confidence("oscars", pic, results.all, {
      ...s,
      stabilitySigma: 0.8,
    });
    expect(otherSigma).not.toEqual(base);
  });

  it("produces ordered, bounded ranges around the central winP", () => {
    const { prediction, results } = make();
    const pic = cat({ prediction }, "oscars", "pic");
    const s = prediction.defaultSettings();
    const central = prediction.predict("oscars", pic, results.all, s);
    const conf = prediction.confidence("oscars", pic, results.all, s);
    expect(conf.holdRate).not.toBeNull();
    if (conf.holdRate === null) return;
    expect(conf.holdRate).toBeGreaterThan(0);
    expect(conf.holdRate).toBeLessThanOrEqual(1);
    for (const p of central) {
      const range = conf.ranges.get(p.key);
      expect(range).toBeDefined();
      if (!range) continue;
      const [lo, hi] = range;
      expect(lo).toBeGreaterThanOrEqual(0);
      expect(lo).toBeLessThanOrEqual(hi);
      expect(hi).toBeLessThanOrEqual(1);
    }
  });

  it("collapses to central point estimates at sigma 0", () => {
    const { prediction, results } = make();
    const pic = cat({ prediction }, "oscars", "pic");
    const s = { ...prediction.defaultSettings(), stabilitySigma: 0 };
    const central = prediction.predict("oscars", pic, results.all, s);
    const conf = prediction.confidence("oscars", pic, results.all, s);
    expect(conf.holdRate).toBe(1);
    for (const p of central) {
      expect(conf.ranges.get(p.key)).toEqual([p.winP, p.winP]);
    }
  });

  it("keeps a locked winner at 100% in every draw", () => {
    const effective = [
      ...data.results,
      row({ event: "oscar.winners", cat: "pic", type: "win", film: "fa" }),
    ];
    const svc = make(effective);
    const pic = cat(svc, "oscars", "pic");
    const s = svc.prediction.defaultSettings();
    const conf = svc.prediction.confidence("oscars", pic, effective, s);
    expect(conf.ranges.get("fa|")).toEqual([1, 1]);
    expect(conf.holdRate).toBe(1);
    expect(conf.gap).toBe(1);
    expect(conf.decisiveness).toBe(1);
  });

  it("labels thin evidence low and reports null metrics on empty fields", () => {
    const { prediction, results } = make();
    const s = prediction.defaultSettings();
    const anim = cat({ prediction }, "oscars", "anim");
    const conf = prediction.confidence("oscars", anim, results.all, s);
    expect(conf.label).toBe("Low");
    expect(conf.holdRate).toBeNull();
    expect(conf.decisiveness).toBeNull();
    expect(conf.gap).toBeNull();
    expect(conf.ranges.size).toBe(0);
  });
});

describe("cast draw preparation", () => {
  // Two equal acting-only cast films plus a separate picture-only event
  // supporting A. Without seeding event-local cast scoring with the central
  // field, the picture event is ignored and A's p10 falls below 0.5.
  const castData: SeasonData = {
    films: [
      { id: "ga", title: "Film A" },
      { id: "gb", title: "Film B" },
    ].map((f) => filmSchema.parse(f)),
    bodies: [
      {
        id: "actprec",
        name: "Acting Precursor",
        short: "AP",
        tier: "B",
        kind: "critics",
        events: [
          {
            id: "actprec.winners",
            kind: "winners",
            date: "2026-01-06",
            status: "announced",
            weight: 6,
            cats: ["act"],
          },
        ],
      },
      {
        id: "picprec",
        name: "Picture Precursor",
        short: "PP",
        tier: "B",
        kind: "critics",
        events: [
          {
            id: "picprec.winners",
            kind: "winners",
            date: "2026-01-07",
            status: "announced",
            weight: 6,
            cats: ["pic"],
          },
        ],
      },
    ].map((b) => bodySchema.parse(b)),
    categories: [
      { id: "pic", label: "Picture", person: false },
      { id: "act", label: "Actor", person: true },
      { id: "cast", label: "Cast / Ensemble", person: false },
    ].map((c) => categorySchema.parse(c)),
    tiers: { S: "", A: "", B: "", C: "", D: "" },
    festivals: [],
    calendarExtras: [],
    shortlistResults: [],
    results: [
      row({
        event: "actprec.winners",
        cat: "act",
        type: "nom",
        film: "ga",
        person: "Actor A",
      }),
      row({
        event: "actprec.winners",
        cat: "act",
        type: "nom",
        film: "gb",
        person: "Actor B",
      }),
      row({ event: "picprec.winners", cat: "pic", type: "win", film: "ga" }),
    ],
  };

  it("counts picture-only events toward the cast proxy in draws", () => {
    const svc = createServices({
      data: castData,
      clock: CLOCK,
      store: noopStore,
    });
    const cast = cat(svc, "sag", "cast");
    const s = {
      ...svc.prediction.defaultSettings(),
      stabilitySigma: 0.35,
    };
    const central = svc.prediction.predict("sag", cast, svc.results.all, s);
    const a = central.find((p) => p.film === "ga");
    const b = central.find((p) => p.film === "gb");
    expect(a && b).toBeTruthy();
    if (!a || !b) return;
    expect(a.winP).toBeGreaterThan(b.winP);
    const conf = svc.prediction.confidence("sag", cast, svc.results.all, s);
    const range = conf.ranges.get("ga|");
    expect(range).toBeDefined();
    if (!range) return;
    const [lo, hi] = range;
    expect(lo).toBeGreaterThan(0.5);
    expect(hi).toBeGreaterThan(lo);
    expect(lo).toBeLessThanOrEqual(a.winP);
    expect(hi).toBeGreaterThanOrEqual(a.winP);
  });
});

describe("confidence settings persistence", () => {
  function fakeStore(initial: Record<string, string> = {}) {
    const values = new Map(Object.entries(initial));
    const store: KeyValueStore = {
      get: (key) => values.get(key) ?? null,
      set: (key, value) => {
        values.set(key, value);
      },
    };
    return { values, store };
  }

  it("round-trips temperProbabilities and stabilitySigma", () => {
    const { store } = fakeStore();
    const first = make(data.results, store);
    first.settings.setTemperProbabilities(false);
    first.settings.setStabilitySigma(0.7);
    const second = make(data.results, store);
    const s = second.settings.getSnapshot();
    expect(s.temperProbabilities).toBe(false);
    expect(s.stabilitySigma).toBe(0.7);
  });

  it("rejects out-of-range sigma and unchanged no-ops", () => {
    const { settings } = make();
    const s0 = settings.getSnapshot();
    settings.setStabilitySigma(-0.1);
    settings.setStabilitySigma(CONFIDENCE_CONFIG.maxSigma + 0.1);
    settings.setStabilitySigma(Number.NaN);
    settings.setTemperProbabilities(true);
    expect(settings.getSnapshot()).toBe(s0);
    settings.setStabilitySigma(0.9);
    expect(settings.getSnapshot().stabilitySigma).toBe(0.9);
    settings.setTemperProbabilities(false);
    expect(settings.getSnapshot().temperProbabilities).toBe(false);
  });
});
