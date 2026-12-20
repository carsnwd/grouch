import { describe, expect, it } from "vitest";
import { resultSchema } from "../src/data/schema";
import type { Result, Target, TargetCat } from "../src";
import { catalog, prediction, results } from "./golden-harness";

const defaults = prediction.defaultSettings();
const oscars = prediction.getTarget("oscars");
const gg = prediction.getTarget("gg");
const cca = prediction.getTarget("cca");

const catOf = (target: Target, id: string): TargetCat => {
  const tc = target.cats.find((c) => c.id === id);
  if (!tc) throw new Error(`${target.id}.${id} category missing`);
  return tc;
};
const rows = (raw: readonly unknown[]): readonly Result[] =>
  raw.map((r) => resultSchema.parse(r));

const pic = catOf(oscars, "pic");
const act = catOf(oscars, "act");
const actr = catOf(oscars, "actr");
const intl = catOf(oscars, "intl");
const doc = catOf(oscars, "doc");
const anim = catOf(oscars, "anim");

const ACT_KEYS = [
  "artificial|Yura Borisov",
  "behemoth|Pedro Pascal",
  "coward|Emmanuel Macchia & Valentin Campagne",
  "digger|Tom Cruise",
  "elsinore|Andrew Scott",
  "fjord|Sebastian Stan",
  "invite|Seth Rogen",
  "iplay|Anthony Ippolito",
  "latefame|Willem Dafoe",
  "odyssey|Matt Damon",
  "phm|Ryan Gosling",
  "pickpocket|John Turturro",
  "primetime|Robert Pattinson",
  "unioncounty|Will Poulter",
  "whn|John Malkovich",
  "ymymym|Mahershala Ali",
];

const ACTR_KEYS = [
  "bedford|Moon Choi",
  "camp|Hannah Einbinder",
  "debut|Julianne Moore",
  "disclosure|Emily Blunt",
  "drama|Zendaya",
  "fatherland|Sandra Hüller",
  "fjord|Renate Reinsve",
  "gentle|Léa Seydoux",
  "huntress|Adriana Paz",
  "invite|Olivia Wilde",
  "mistygreen|Rosalind Eleazar",
  "obsession|Inde Navarrette",
  "possible|Jeon Do-yeon",
  "queen|Juliette Binoche",
  "rose|Sandra Hüller",
  "sudden|Virginie Efira",
  "wicker|Olivia Colman",
  "womanunknown|Mathilde Arcel",
];

const INTL_SHORTLIST = [
  "adultsup",
  "sudden",
  "benimana",
  "coward",
  "dreamed",
  "fatherland",
  "filipinana",
  "fjord",
  "bola",
  "minotaur",
  "middleeast",
  "possible",
  "rehearsals",
  "rose",
  "womanunknown",
];

const DOC_SHORTLIST = [
  "amdoctor",
  "askejean",
  "bend",
  "birdswar",
  "fourteenth",
  "foxpink",
  "musk",
  "naza",
  "harlem",
  "oneinmillion",
  "rehearsals",
  "remake",
  "stealstory",
  "tohold",
  "ycse",
];

describe("contenderPool", () => {
  it("oscars pic lists every eligible catalog film, scored or not", () => {
    const pool = prediction.contenderPool("oscars", pic, results.all);
    // Oscar Picture eligibility excludes animated films only; docs remain.
    const expected = new Set(
      catalog.films.filter((f) => !f.anim).map((f) => f.id),
    );
    expect(new Set(pool.map((e) => e.film))).toEqual(expected);
    for (const e of pool) {
      expect(e.person).toBeUndefined();
      expect(e.label).toBe(catalog.getFilm(e.film)?.title);
    }
    // Digger has no Picture results but is eligible, so it must be pickable.
    const digger = pool.find((e) => e.film === "digger");
    expect(digger).toMatchObject({
      key: "digger|",
      film: "digger",
      label: "Digger",
    });
    // Default cross-blend lifts Digger into the pic field off its Globe
    // director/actor noms, so it counts as scored under default settings.
    expect(digger?.inScoredField).toBe(true);
    expect(
      prediction
        .contenderPool("oscars", pic, results.all, {
          settings: { ...defaults, crossBlend: false },
        })
        .find((e) => e.film === "digger")?.inScoredField,
    ).toBe(false);
    // A film with no results anywhere is never in the scored field.
    expect(pool.find((e) => e.film === "blueheron")?.inScoredField).toBe(false);
  });

  it("oscars acting pools list the known pairs of the base category", () => {
    expect(
      new Set(
        prediction.contenderPool("oscars", act, results.all).map((e) => e.key),
      ),
    ).toEqual(new Set(ACT_KEYS));
    expect(
      new Set(
        prediction.contenderPool("oscars", actr, results.all).map((e) => e.key),
      ),
    ).toEqual(new Set(ACTR_KEYS));
    // Split Globe categories feed the shared base pools.
    for (const key of ["digger|Tom Cruise", "behemoth|Pedro Pascal"]) {
      expect(ACT_KEYS).toContain(key);
    }
    for (const key of ["sudden|Virginie Efira", "wicker|Olivia Colman"]) {
      expect(ACTR_KEYS).toContain(key);
    }
  });

  it("person pools take known pairs from every event, even the target's own", () => {
    const extra = rows([
      // Only exists on oscar's own event: excluded from scoring but still
      // a lockable pair, so it belongs in the pool.
      {
        event: "oscar.nominations",
        cat: "act",
        type: "nom",
        film: "cliff",
        person: "Colman Domingo",
      },
      // Missing person: not a person contender.
      { event: "lafca.winners", cat: "act", type: "win", film: "digger" },
      // Wrong category: supporting, not lead.
      {
        event: "lafca.winners",
        cat: "sact",
        type: "win",
        film: "cliff",
        person: "Colman Domingo",
      },
      // Repeated rows collapse to a single pool entry.
      {
        event: "lafca.winners",
        cat: "act",
        type: "win",
        film: "unioncounty",
        person: "Will Poulter",
      },
      {
        event: "lafca.winners",
        cat: "act",
        type: "win",
        film: "unioncounty",
        person: "Will Poulter",
      },
    ]);
    const effective = [...results.all, ...extra];
    const pool = prediction.contenderPool("oscars", act, effective);
    expect(new Set(pool.map((e) => e.key))).toEqual(
      new Set([...ACT_KEYS, "cliff|Colman Domingo"]),
    );
    const own = pool.find((e) => e.key === "cliff|Colman Domingo");
    expect(own).toBeDefined();
    // The own-event row locks it into the field with zero score.
    expect(own?.inScoredField).toBe(true);
    expect(
      prediction
        .predict("oscars", act, effective, defaults)
        .find((p) => p.key === "cliff|Colman Domingo"),
    ).toMatchObject({ score: 0, locked: "nom" });
  });

  it("announced nominees sort first for the given event/category", () => {
    const pool = prediction.contenderPool("oscars", act, results.all, {
      announcedFor: gg.winEvent,
      announcedCategory: act.id,
    });
    const announced = new Set([
      "odyssey|Matt Damon",
      "behemoth|Pedro Pascal",
      "primetime|Robert Pattinson",
      "elsinore|Andrew Scott",
      "fjord|Sebastian Stan",
      "pickpocket|John Turturro",
      "artificial|Yura Borisov",
      "digger|Tom Cruise",
      "phm|Ryan Gosling",
      "iplay|Anthony Ippolito",
      "whn|John Malkovich",
      "invite|Seth Rogen",
    ]);
    expect(
      pool
        .slice(0, announced.size)
        .map((e) => e.key)
        .sort(),
    ).toEqual([...announced].sort());
    for (const e of pool.slice(announced.size)) {
      expect(announced.has(e.key)).toBe(false);
    }
    for (let i = announced.size + 1; i < pool.length; i++) {
      expect(
        pool[i].label.localeCompare(pool[i - 1].label),
      ).toBeGreaterThanOrEqual(0);
    }
  });

  it("oscars intl/doc list only shortlisted films, anim only animated", () => {
    expect(
      new Set(
        prediction
          .contenderPool("oscars", intl, results.all)
          .map((e) => e.film),
      ),
    ).toEqual(new Set(INTL_SHORTLIST));
    expect(
      new Set(
        prediction.contenderPool("oscars", doc, results.all).map((e) => e.film),
      ),
    ).toEqual(new Set(DOC_SHORTLIST));
    expect(
      new Set(
        prediction
          .contenderPool("oscars", anim, results.all)
          .map((e) => e.film),
      ),
    ).toEqual(new Set(catalog.films.filter((f) => f.anim).map((f) => f.id)));
    // intl-flagged but not shortlisted films are not pickable for oscars.
    for (const film of ["salvation", "dau", "yellow"]) {
      expect(
        prediction
          .contenderPool("oscars", intl, results.all)
          .some((e) => e.film === film),
      ).toBe(false);
    }
  });

  it("fixed fields list only the announced nominees, in order", () => {
    const picD = catOf(gg, "pic_d");
    const pool = prediction.contenderPool("gg", picD, results.all);
    expect(pool.map((e) => e.key)).toEqual([
      "sudden|",
      "clubkid|",
      "fjord|",
      "bola|",
      "odyssey|",
      "possible|",
    ]);
    for (const e of pool) expect(e.inScoredField).toBe(true);

    const ccaPic = catOf(cca, "pic");
    expect(
      prediction.contenderPool("cca", ccaPic, results.all).map((e) => e.key),
    ).toEqual([
      "dune3|",
      "elsinore|",
      "iplay|",
      "invite|",
      "bola|",
      "odyssey|",
      "possible|",
      "phm|",
      "whn|",
      "ycse|",
    ]);
  });
});

describe("lock eligibility", () => {
  const picD = catOf(gg, "pic_d");

  it("a winner lock outside a fixed field is ignored", () => {
    const baseline = prediction.predict("gg", picD, results.all, defaults);
    const outsider = [
      ...results.all,
      ...rows([
        {
          event: "gg.winners",
          cat: "pic_d",
          type: "win",
          film: "digger",
        },
      ]),
    ];
    expect(prediction.predict("gg", picD, outsider, defaults)).toEqual(
      baseline,
    );
    const announced = [
      ...results.all,
      ...rows([
        {
          event: "gg.winners",
          cat: "pic_d",
          type: "win",
          film: "odyssey",
        },
      ]),
    ];
    expect(
      prediction
        .predict("gg", picD, announced, defaults)
        .find((p) => p.film === "odyssey"),
    ).toMatchObject({ locked: "win", winP: 1 });
  });

  it("oscars intl ignores non-shortlisted nomination and winner locks", () => {
    const baseline = prediction.predict("oscars", intl, results.all, defaults);
    const outsider = [
      ...results.all,
      ...rows([
        {
          event: "oscar.nominations",
          cat: "intl",
          type: "nom",
          film: "salvation",
        },
        {
          event: "oscar.winners",
          cat: "intl",
          type: "win",
          film: "salvation",
        },
      ]),
    ];
    expect(prediction.predict("oscars", intl, outsider, defaults)).toEqual(
      baseline,
    );
    // A shortlisted lock still applies.
    const valid = [
      ...results.all,
      ...rows([
        {
          event: "oscar.nominations",
          cat: "intl",
          type: "nom",
          film: "rose",
        },
      ]),
    ];
    expect(
      prediction
        .predict("oscars", intl, valid, defaults)
        .find((p) => p.film === "rose"),
    ).toMatchObject({ locked: "nom", nomP: 1 });
  });
});

describe("topPredictions locked visibility", () => {
  it("locked contenders stay visible beyond the limit", () => {
    const locks = [
      ...results.all,
      ...rows([
        {
          event: "oscar.nominations",
          cat: "pic",
          type: "nom",
          film: "digger",
        },
        {
          event: "oscar.nominations",
          cat: "pic",
          type: "nom",
          film: "blueheron",
        },
      ]),
    ];
    const top = prediction.topPredictions("oscars", pic, locks, defaults, 1);
    expect(top.map((p) => p.key).sort()).toEqual(["blueheron|", "digger|"]);
    expect(top.every((p) => p.locked === "nom")).toBe(true);
  });

  it("a zero-score lock gets nomP 1 and the field still expects N nominees", () => {
    const locks = [
      ...results.all,
      ...rows([
        {
          event: "oscar.nominations",
          cat: "pic",
          type: "nom",
          film: "digger",
        },
      ]),
    ];
    const preds = prediction.predict("oscars", pic, locks, defaults);
    expect(preds.find((p) => p.film === "digger")).toMatchObject({
      locked: "nom",
      nomP: 1,
    });
    const capped = preds.filter((p) => p.nomP === 0.99).length;
    const expected = Math.min(pic.slots, preds.length);
    const sum = preds.reduce((a, p) => a + p.nomP, 0);
    expect(sum).toBeLessThanOrEqual(expected + 1e-3);
    expect(sum).toBeGreaterThanOrEqual(expected - capped * 0.01 - 1e-3);
  });
});
