import { describe, expect, it } from "vitest";
import { createServices } from "../src";
import {
  bodyIdSchema,
  categoryIdSchema,
  filmIdSchema,
  resultSchema,
} from "../src/data/schema";
import { results as prototype } from "./golden-harness";
import { seasonData } from "./season-fixture";

const parse = resultSchema.parse.bind(resultSchema);
const rows = [
  parse({ body: "a_body", cat: "pic", type: "win", film: "odyssey" }),
  parse({ body: "a_body", cat: "dir", type: "nom", film: "bola" }),
  parse({ body: "b_body", cat: "pic", type: "nom", film: "ycse" }),
];

const { results: svc } = createServices({
  data: seasonData,
  results: rows,
  clock: { today: () => "2026-12-19" },
});

describe("ResultsService", () => {
  it("filters by body, category and their intersection", () => {
    const aBody = bodyIdSchema.parse("a_body");
    const bBody = bodyIdSchema.parse("b_body");
    expect(svc.byBody(aBody, rows)).toHaveLength(2);
    expect(svc.byBody(bBody, rows)).toHaveLength(1);
    const pic = categoryIdSchema.parse("pic");
    expect(svc.byCategory(pic, rows)).toHaveLength(2);
    expect(svc.byBodyCategory(aBody, pic, rows)).toHaveLength(1);
    expect(svc.byBodyCategory(aBody, pic, rows)[0].film).toBe("odyssey");
    expect(svc.byBodyCategory(bBody, pic, rows)[0].film).toBe("ycse");
  });

  it("keeps base rows intact when effective rows are passed", () => {
    const pic = categoryIdSchema.parse("pic");
    const aBody = bodyIdSchema.parse("a_body");
    expect(svc.all).toHaveLength(3);
    expect(svc.byBody(aBody, [])).toHaveLength(0);
    expect(svc.byCategory(pic, [rows[0]])).toEqual([rows[0]]);
    expect(svc.byBodyCategory(aBody, pic, [rows[0], rows[2]])).toEqual([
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
    expect(
      prototype.isOnOscarShortlist(intl, filmIdSchema.parse("sudden")),
    ).toBe(true);
    expect(prototype.isOnOscarShortlist(doc, filmIdSchema.parse("ycse"))).toBe(
      true,
    );
    expect(prototype.isOnOscarShortlist(intl, filmIdSchema.parse("ycse"))).toBe(
      false,
    );
    // A scenario/effective row cannot add to the base shortlist: the lookup
    // is derived from the service's own `all` rows only.
    const { results: scoped } = createServices({
      data: seasonData,
      results: [
        ...prototype.all,
        parse({ body: "oscars_sl", cat: "intl", type: "list", film: "ycse" }),
      ],
      clock: { today: () => "2026-12-19" },
    });
    expect(scoped.isOnOscarShortlist(intl, filmIdSchema.parse("ycse"))).toBe(
      true,
    );
    expect(prototype.isOnOscarShortlist(intl, filmIdSchema.parse("ycse"))).toBe(
      false,
    );
  });

  it("parses one untrusted row into a Result and throws on invalid data", () => {
    const parsed = svc.parse({
      body: "a_body",
      cat: "pic",
      type: "win",
      film: "odyssey",
    });
    expect(parsed).toEqual(rows[0]);
    expect(() => svc.parse({ body: "x" })).toThrow();
  });

  it("parseStored keeps the valid subset in order and rejects non-arrays", () => {
    const bad = { body: "not-a-result" };
    expect(
      svc.parseStored([
        { body: "a_body", cat: "pic", type: "win", film: "odyssey" },
        bad,
        { body: "b_body", cat: "pic", type: "nom", film: "ycse" },
      ]),
    ).toEqual([rows[0], rows[2]]);
    expect(svc.parseStored("not-an-array")).toEqual([]);
    expect(svc.parseStored([bad, { cat: 7 }])).toEqual([]);
  });

  it("parseStored keeps normal input while dropping unknown fields", () => {
    expect(
      svc.parseStored([
        {
          body: "a_body",
          cat: "pic",
          type: "win",
          film: "odyssey",
          person: "Someone",
          bogus: "extra",
        },
      ]),
    ).toEqual([
      {
        body: "a_body",
        cat: "pic",
        type: "win",
        film: "odyssey",
        person: "Someone",
      },
    ]);
  });

  it("parseStored rejects malformed rows", () => {
    const valid = { body: "a_body", cat: "pic", type: "win", film: "odyssey" };
    expect(svc.parseStored([{ ...valid, person: 5 }])).toEqual([]);
    expect(svc.parseStored([{ ...valid, note: null }])).toEqual([]);
    expect(svc.parseStored([{ ...valid, body: "" }])).toEqual([]);
    expect(svc.parseStored([{ ...valid, cat: undefined }])).toEqual([]);
    expect(svc.parseStored([{ ...valid, type: "bogus" }])).toEqual([]);
    expect(svc.parseStored(["not-an-object"])).toEqual([]);
  });

  it("nominationsFor maps winner events to their nomination bodies", () => {
    const cca = prototype.byBody(bodyIdSchema.parse("cca"), prototype.all);
    expect(cca.length).toBeGreaterThan(0);
    expect(prototype.nominationsFor(bodyIdSchema.parse("cca_w"))).toEqual(cca);
    expect(
      prototype.nominationsFor(bodyIdSchema.parse("unmapped_body")),
    ).toEqual([]);
  });
});
