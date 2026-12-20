import { describe, expect, it } from "vitest";
import { createServices, toEventId } from "../src";
import {
  bodyIdSchema,
  categoryIdSchema,
  eventIdSchema,
  filmIdSchema,
  resultSchema,
} from "../src/data/schema";
import { seasonData, unavailableStore } from "./season-fixture";

const { results } = createServices({
  data: seasonData,
  clock: { today: () => "2026-12-19" },
  store: unavailableStore,
});

const parse = resultSchema.parse.bind(resultSchema);
const rows = [
  parse({ event: "a_body.winners", cat: "pic", type: "win", film: "odyssey" }),
  parse({ event: "a_body.winners", cat: "dir", type: "nom", film: "bola" }),
  parse({ event: "b_body.winners", cat: "pic", type: "nom", film: "ycse" }),
];

const { results: svc } = createServices({
  data: seasonData,
  results: rows,
  clock: { today: () => "2026-12-19" },
  store: unavailableStore,
});

describe("ResultsService", () => {
  it("filters by event, category and their intersection", () => {
    const aEvent = eventIdSchema.parse("a_body.winners");
    const bEvent = eventIdSchema.parse("b_body.winners");
    expect(svc.byEvent(aEvent, rows)).toHaveLength(2);
    expect(svc.byEvent(bEvent, rows)).toHaveLength(1);
    const pic = categoryIdSchema.parse("pic");
    expect(svc.byCategory(pic, rows)).toHaveLength(2);
    expect(svc.byEventCategory(aEvent, pic, rows)).toHaveLength(1);
    expect(svc.byEventCategory(aEvent, pic, rows)[0].film).toBe("odyssey");
    expect(svc.byEventCategory(bEvent, pic, rows)[0].film).toBe("ycse");
  });

  it("keeps base rows intact when effective rows are passed", () => {
    const pic = categoryIdSchema.parse("pic");
    const aEvent = eventIdSchema.parse("a_body.winners");
    expect(svc.all).toHaveLength(3);
    expect(svc.byEvent(aEvent, [])).toHaveLength(0);
    expect(svc.byCategory(pic, [rows[0]])).toEqual([rows[0]]);
    expect(svc.byEventCategory(aEvent, pic, [rows[0], rows[2]])).toEqual([
      rows[0],
    ]);
  });

  it("identifies contenders as film|person", () => {
    const film = filmIdSchema.parse("odyssey");
    expect(svc.keyOf(film)).toBe("odyssey|");
    expect(svc.keyOf(film, "C. Nolan")).toBe("odyssey|C. Nolan");
  });

  it("labels contenders by person or film title", () => {
    const film = filmIdSchema.parse("odyssey");
    expect(svc.labelOf(film)).toBe("The Odyssey");
    expect(svc.labelOf(film, "C. Nolan")).toBe("C. Nolan");
    expect(svc.labelOf(filmIdSchema.parse("nope"))).toBe("nope");
  });

  it("derives the Oscar shortlists from base rows only", () => {
    const intl = categoryIdSchema.parse("intl");
    const doc = categoryIdSchema.parse("doc");
    expect(results.isOnOscarShortlist(intl, filmIdSchema.parse("sudden"))).toBe(
      true,
    );
    expect(results.isOnOscarShortlist(doc, filmIdSchema.parse("ycse"))).toBe(
      true,
    );
    expect(results.isOnOscarShortlist(intl, filmIdSchema.parse("ycse"))).toBe(
      false,
    );
    // A scenario/effective row cannot add to the base shortlist: the lookup
    // is derived from the service's own `all` rows only.
    const { results: scoped } = createServices({
      data: seasonData,
      results: [
        ...results.all,
        parse({
          event: "oscars_sl.winners",
          cat: "intl",
          type: "list",
          film: "ycse",
        }),
      ],
      clock: { today: () => "2026-12-19" },
      store: unavailableStore,
    });
    expect(scoped.isOnOscarShortlist(intl, filmIdSchema.parse("ycse"))).toBe(
      true,
    );
    expect(results.isOnOscarShortlist(intl, filmIdSchema.parse("ycse"))).toBe(
      false,
    );
  });

  it("parses one untrusted row into a Result and throws on invalid data", () => {
    const parsed = svc.parse({
      event: "a_body.winners",
      cat: "pic",
      type: "win",
      film: "odyssey",
    });
    expect(parsed).toEqual(rows[0]);
    expect(() => svc.parse({ event: "x" })).toThrow();
    expect(() =>
      svc.parse({
        event: "a_body.other",
        cat: "pic",
        type: "win",
        film: "odyssey",
      }),
    ).toThrow();
  });

  it("parseStored keeps the valid subset in order and rejects non-arrays", () => {
    const bad = { event: "not-a-result" };
    expect(
      svc.parseStored([
        {
          event: "a_body.winners",
          cat: "pic",
          type: "win",
          film: "odyssey",
        },
        bad,
        { event: "b_body.winners", cat: "pic", type: "nom", film: "ycse" },
      ]),
    ).toEqual([rows[0], rows[2]]);
    expect(svc.parseStored("not-an-array")).toEqual([]);
    expect(svc.parseStored([bad, { cat: 7 }])).toEqual([]);
  });

  it("parseStored keeps normal input while dropping unknown fields", () => {
    expect(
      svc.parseStored([
        {
          event: "a_body.winners",
          cat: "pic",
          type: "win",
          film: "odyssey",
          person: "Someone",
          bogus: "extra",
        },
      ]),
    ).toEqual([
      {
        event: "a_body.winners",
        cat: "pic",
        type: "win",
        film: "odyssey",
        person: "Someone",
      },
    ]);
  });

  it("parseStored rejects malformed rows", () => {
    const valid = {
      event: "a_body.winners",
      cat: "pic",
      type: "win",
      film: "odyssey",
    };
    expect(svc.parseStored([{ ...valid, person: 5 }])).toEqual([]);
    expect(svc.parseStored([{ ...valid, note: null }])).toEqual([]);
    expect(svc.parseStored([{ ...valid, event: "" }])).toEqual([]);
    expect(svc.parseStored([{ ...valid, event: "a_body" }])).toEqual([]);
    expect(svc.parseStored([{ ...valid, cat: undefined }])).toEqual([]);
    expect(svc.parseStored([{ ...valid, type: "bogus" }])).toEqual([]);
    expect(svc.parseStored(["not-an-object"])).toEqual([]);
  });

  it("nominationsFor returns a show's announced nominations for its winners event", () => {
    for (const body of ["cca", "gg", "spirit", "london"] as const) {
      const nominations = toEventId(bodyIdSchema.parse(body), "nominations");
      const winners = toEventId(bodyIdSchema.parse(body), "winners");
      const announced = results.byEvent(nominations, results.all);
      expect(announced.length).toBeGreaterThan(0);
      expect(results.nominationsFor(winners)).toEqual(announced);
    }
    // Static representatives of each show's announced field.
    expect(
      results.nominationsFor(eventIdSchema.parse("cca.winners")),
    ).toContainEqual({
      event: "cca.nominations",
      cat: "pic",
      type: "nom",
      film: "odyssey",
    });
    expect(
      results.nominationsFor(eventIdSchema.parse("gg.winners")),
    ).toContainEqual({
      event: "gg.nominations",
      cat: "pic_d",
      type: "nom",
      film: "sudden",
    });
    expect(
      results.nominationsFor(eventIdSchema.parse("spirit.winners")),
    ).toContainEqual({
      event: "spirit.nominations",
      cat: "pic",
      type: "nom",
      film: "invite",
    });
    expect(
      results.nominationsFor(eventIdSchema.parse("london.winners")),
    ).toContainEqual({
      event: "london.nominations",
      cat: "pic",
      type: "nom",
      film: "odyssey",
    });
  });

  it("nominationsFor is empty for non-winners events and missing nominations events", () => {
    expect(
      results.nominationsFor(eventIdSchema.parse("cca.nominations")),
    ).toEqual([]);
    expect(results.nominationsFor(eventIdSchema.parse("sag.winners"))).toEqual(
      [],
    );
    expect(
      results.nominationsFor(eventIdSchema.parse("unmapped_body.winners")),
    ).toEqual([]);
  });
});
