import { describe, expect, it } from "vitest";
import { parse, stringify } from "yaml";
import {
  parseSeasonData,
  type SeasonFile,
  type SeasonFiles,
  seasonFiles,
} from "../src/data/season-data";
import { rawFiles } from "./season-fixture";

/** All real files as strings, including results/*.yaml; fails if any of the
 *  six required files failed to load. */
const loadFiles = (): Record<SeasonFile, string> => {
  const loaded = { ...rawFiles } as Record<SeasonFile, string>;
  for (const name of seasonFiles) {
    if (typeof loaded[name] !== "string")
      throw new Error(`${name} failed to load`);
  }
  return loaded;
};

/** One real file mutated through parse → mutate → stringify round-trip. */
const mutated = (
  file: SeasonFile,
  mutate: (doc: unknown) => void,
): Record<SeasonFile, string> => {
  const files = loadFiles();
  const doc: unknown = parse(files[file]);
  mutate(doc);
  return { ...files, [file]: stringify(doc, { lineWidth: 0 }) };
};

/** Runs the parser and returns the aggregated error message. */
const problems = (files: SeasonFiles): string => {
  try {
    parseSeasonData(files);
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error("expected parseSeasonData to throw");
};

describe("parseSeasonData", () => {
  it("parses the real data directory", () => {
    const data = parseSeasonData({ ...rawFiles });
    expect(data.films.map((film) => film.title)).toContain("The Odyssey");
    expect(data.festivals.map((fest) => fest.id)).toContain("nyff");
    expect(data.calendarExtras).toHaveLength(4);
    expect(data.calendarExtras[0].label).toBe(
      "Make-Up Artists & Hair Stylists nominations",
    );
    expect(data.shortlistResults).toHaveLength(30);
    expect(data.shortlistResults.map((row) => row.cat)).toEqual([
      ...Array(15).fill("intl"),
      ...Array(15).fill("doc"),
    ]);
    for (const row of data.shortlistResults) {
      expect(row).toMatchObject({
        body: "oscars_sl",
        type: "list",
        note: "Oscar shortlist",
      });
    }
  });

  it("reports load errors and missing files in the aggregated message", () => {
    const message = problems({
      "films.yaml": new Error("ENOENT: no such file"),
      "bodies.yaml": undefined,
    });
    expect(message).toContain("films.yaml: $: ENOENT");
    expect(message).toContain("bodies.yaml: $: file not loaded");
  });

  it("aggregates YAML, unknown-film and duplicate problems in one error", () => {
    const files = mutated("films.yaml", (doc) => {
      const films = doc as { id: string }[];
      films.push({ ...films[0] });
    });
    const shorts = parse(files["shortlists.yaml"]) as { intl: string[] };
    shorts.intl[0] = "ghostfilm";
    files["shortlists.yaml"] = stringify(shorts, { lineWidth: 0 });
    files["calendar.yaml"] = "- date: [unclosed\n";
    const filmCount = (parse(loadFiles()["films.yaml"]) as unknown[]).length;
    const message = problems(files);
    expect(message).toContain(
      `films.yaml: [${filmCount}].id: Duplicate film ID "odyssey"`,
    );
    expect(message).toContain(
      'shortlists.yaml: intl[0]: Unknown film ID "ghostfilm"',
    );
    expect(message).toContain("calendar.yaml: $:");
  });

  it("rejects a duplicate body id by its actual index", () => {
    const files = mutated("bodies.yaml", (doc) => {
      const { bodies } = doc as { bodies: { id: string }[] };
      // Deep copy: sharing the cats array would emit a YAML alias, which the
      // strict parser rejects before the duplicate id is ever reached.
      bodies.push(structuredClone(bodies[0]));
    });
    const bodies = (parse(loadFiles()["bodies.yaml"]) as { bodies: unknown[] })
      .bodies;
    expect(problems(files)).toContain(
      `bodies.yaml: bodies[${bodies.length}].id: Duplicate body ID "sundance"`,
    );
  });

  it("rejects a duplicate category id", () => {
    const files = mutated("categories.yaml", (doc) => {
      const cats = doc as { id: string }[];
      cats.push({ ...cats[0] });
    });
    const count = (parse(loadFiles()["categories.yaml"]) as unknown[]).length;
    expect(problems(files)).toContain(
      `categories.yaml: [${count}].id: Duplicate category ID "pic"`,
    );
  });

  it("rejects a duplicate festival recap id", () => {
    const files = mutated("festivals.yaml", (doc) => {
      const fests = doc as { id: string }[];
      fests.push({ ...fests[0] });
    });
    expect(problems(files)).toContain(
      'festivals.yaml: [6].id: Duplicate festival ID "sundance"',
    );
  });

  it("rejects a duplicate category inside a body's cats", () => {
    const real = parse(loadFiles()["bodies.yaml"]) as {
      bodies: { id: string; cats?: string[] }[];
    };
    const index = real.bodies.findIndex((b) => b.cats && b.cats.length > 0);
    const cat = real.bodies[index].cats?.[0] ?? "";
    const j = real.bodies[index].cats?.length ?? 0;
    const files = mutated("bodies.yaml", (doc) => {
      const { bodies } = doc as { bodies: { cats?: string[] }[] };
      const target = bodies.find((b) => b.cats && b.cats.length > 0);
      target?.cats?.push(cat);
    });
    expect(problems(files)).toContain(
      `bodies.yaml: bodies[${index}].cats[${j}]: Duplicate category "${cat}"`,
    );
  });

  it("rejects a body missing its cats list", () => {
    const files = mutated("bodies.yaml", (doc) => {
      const { bodies } = doc as { bodies: Record<string, unknown>[] };
      delete bodies[0].cats;
    });
    expect(problems(files)).toContain("bodies.yaml: bodies[0].cats:");
  });

  it("rejects a duplicate film inside one shortlist", () => {
    const files = mutated("shortlists.yaml", (doc) => {
      const shorts = doc as { intl: string[] };
      shorts.intl.push(shorts.intl[0]);
    });
    expect(problems(files)).toContain(
      'shortlists.yaml: intl[15]: Duplicate film ID "adultsup"',
    );
  });

  it("rejects a shortlist category key missing from the catalog", () => {
    const files = mutated("categories.yaml", (doc) => {
      const cats = doc as { id: string }[];
      cats.splice(
        cats.findIndex((cat) => cat.id === "intl"),
        1,
      );
    });
    expect(problems(files)).toContain(
      'shortlists.yaml: intl: Unknown category ID "intl"',
    );
  });

  it("rejects a body category missing from the catalog", () => {
    const files = mutated("categories.yaml", (doc) => {
      const cats = doc as { id: string }[];
      cats.splice(
        cats.findIndex((cat) => cat.id === "pic"),
        1,
      );
    });
    expect(problems(files)).toContain('Unknown category "pic"');
  });

  it("rejects a shortlists file without the intl key", () => {
    const files = mutated("shortlists.yaml", (doc) => {
      delete (doc as Record<string, unknown>).intl;
    });
    expect(problems(files)).toContain("shortlists.yaml: intl:");
  });

  it("rejects a shortlist body with no matching award body", () => {
    const files = mutated("bodies.yaml", (doc) => {
      const { bodies } = doc as { bodies: { id: string }[] };
      bodies.splice(
        bodies.findIndex((body) => body.id === "oscars_sl"),
        1,
      );
    });
    expect(problems(files)).toContain(
      'shortlists.yaml: body: Unknown body ID "oscars_sl"',
    );
  });

  it("rejects an unknown festival body and top film", () => {
    const files = mutated("festivals.yaml", (doc) => {
      const fests = doc as { body: string; topFilm: string }[];
      fests[0].body = "bogusfest";
      fests[1].topFilm = "bogusfilm";
    });
    const message = problems(files);
    expect(message).toContain(
      'festivals.yaml: [0].body: Unknown body ID "bogusfest"',
    );
    expect(message).toContain(
      'festivals.yaml: [1].topFilm: Unknown film ID "bogusfilm"',
    );
  });

  it("rejects a juried top film on a festival without a body", () => {
    const files = mutated("festivals.yaml", (doc) => {
      const fests = doc as { id: string; topFilm: string }[];
      const nyff = fests.findIndex((f) => f.id === "nyff");
      fests[nyff].topFilm = "clubkid";
    });
    expect(problems(files)).toContain(
      'festivals.yaml: [5].topFilm: Top film "clubkid" requires a body',
    );
  });

  it("keeps actual indices when an earlier entry is malformed", () => {
    const files = mutated("films.yaml", (doc) => {
      const films = doc as Record<string, unknown>[];
      delete films[1].title;
      films.push({ ...films[0] });
    });
    const filmCount = (parse(loadFiles()["films.yaml"]) as unknown[]).length;
    const message = problems(files);
    expect(message).toContain("films.yaml: [1].title:");
    expect(message).toContain(
      `films.yaml: [${filmCount}].id: Duplicate film ID "odyssey"`,
    );
  });

  it("reports schema paths and a missing file together", () => {
    const files: SeasonFiles = mutated("bodies.yaml", (doc) => {
      (doc as { bodies: { date: string }[] }).bodies[2].date = "soon";
    });
    files["categories.yaml"] = undefined;
    const message = problems(files);
    expect(message).toContain("bodies.yaml: bodies[2].date:");
    expect(message).toContain("categories.yaml: $:");
  });
});

describe("parseSeasonData result files", () => {
  it("assembles YAML results with derived shortlists at the oscars_sl position", () => {
    const data = parseSeasonData({ ...rawFiles });
    expect(data.results).toContainEqual({
      body: "afca",
      cat: "pic",
      type: "win",
      film: "ycse",
    });
    expect(data.results.filter((row) => row.body === "oscars_sl")).toEqual(
      data.shortlistResults,
    );
    // Bodies emit in catalog order: aafca precedes afca as in bodies.yaml.
    const bodies = data.results.map((row) => row.body as string);
    expect(bodies.indexOf("aafca")).toBeLessThan(bodies.indexOf("afca"));
    // A body's rows keep file order, grouped by winners:/category.
    const lafca = data.results
      .filter((row) => row.body === "lafca")
      .map((row) => `${row.cat}:${row.type}`);
    expect(lafca.slice(0, 8)).toEqual([
      "pic:win",
      "pic:runner",
      "dir:win",
      "dir:runner",
      "actr:win",
      "actr:runner",
      "actr:runner",
      "act:win",
    ]);
  });

  it("rejects a results file whose name is not a known body", () => {
    const files = loadFiles();
    files["results/nobody.yaml"] =
      "winners:\n  pic:\n    - { type: win, film: odyssey }\n";
    expect(problems(files)).toContain(
      'results/nobody.yaml: $: Unknown body ID "nobody"',
    );
  });

  it("rejects an unknown film and an unknown category in one file", () => {
    const files = mutated("results/afca.yaml", (doc) => {
      const winners = (doc as { winners: Record<string, unknown[]> }).winners;
      winners.pic.push({ type: "win", film: "ghostfilm" });
      winners.fake_cat = [{ type: "win", film: "ghostalso" }];
    });
    const message = problems(files);
    expect(message).toContain(
      'results/afca.yaml: winners.pic[1].film: Unknown film ID "ghostfilm"',
    );
    expect(message).toContain(
      'results/afca.yaml: winners.fake_cat: Unknown category "fake_cat"',
    );
    // Rows under an unknown category still get their own row-level checks.
    expect(message).toContain(
      'results/afca.yaml: winners.fake_cat[0].film: Unknown film ID "ghostalso"',
    );
  });

  it("rejects a category not listed in the body's cats", () => {
    const files = mutated("results/london.yaml", (doc) => {
      (doc as { nominations: Record<string, unknown[]> }).nominations.anim = [
        { type: "nom", film: "odyssey" },
      ];
    });
    expect(problems(files)).toContain("results/london.yaml: nominations.anim:");
  });

  it("reports a malformed row by indexed path without a film check", () => {
    const files = mutated("results/afca.yaml", (doc) => {
      (doc as { winners: { pic: unknown[] } }).winners.pic.push({
        type: "bogus",
        film: "ghostfilm",
      });
    });
    const message = problems(files);
    expect(message).toContain("results/afca.yaml: winners.pic[1].type:");
    expect(message).not.toContain("ghostfilm");
  });

  it("rejects Globe split lookalikes and splits on other bodies", () => {
    const lookalike = mutated("results/gg.yaml", (doc) => {
      (doc as { nominations: Record<string, unknown[]> }).nominations.dir_d = [
        { type: "nom", film: "odyssey", person: "X" },
      ];
    });
    expect(problems(lookalike)).toContain(
      'results/gg.yaml: nominations.dir_d: Unknown category "dir_d"',
    );
    // pic_d is a registered category, but afca does not award it.
    const wrongBody = mutated("results/afca.yaml", (doc) => {
      (doc as { winners: Record<string, unknown[]> }).winners.pic_d = [
        { type: "win", film: "ycse" },
      ];
    });
    expect(problems(wrongBody)).toContain(
      'results/afca.yaml: winners.pic_d: Category "pic_d" is not listed in body "afca" cats',
    );
  });

  it("treats a registered split category removed from the registry as unknown", () => {
    const files = mutated("categories.yaml", (doc) => {
      const cats = doc as { id: string }[];
      cats.splice(
        cats.findIndex((cat) => cat.id === "pic_d"),
        1,
      );
    });
    expect(problems(files)).toContain(
      'results/gg.yaml: nominations.pic_d: Unknown category "pic_d"',
    );
  });

  it("rejects a duplicate result identity even with a different note", () => {
    const files = mutated("results/afca.yaml", (doc) => {
      (doc as { winners: { pic: unknown[] } }).winners.pic.push({
        type: "win",
        film: "ycse",
        note: "Duplicate with a different note",
      });
    });
    expect(problems(files)).toContain(
      "results/afca.yaml: winners.pic[1]: Duplicate result",
    );
  });

  it("rejects a results row duplicating a canonical shortlist row", () => {
    const files = loadFiles();
    files["results/oscars_sl.yaml"] =
      "winners:\n  intl:\n    - { type: list, film: adultsup }\n";
    expect(problems(files)).toContain(
      "results/oscars_sl.yaml: winners.intl[0]: Duplicate result",
    );
  });

  it("rejects a row carrying a stray order key under the strict schema", () => {
    const files = mutated("results/afca.yaml", (doc) => {
      (doc as { winners: { pic: unknown[] } }).winners.pic.push({
        type: "win",
        film: "debut",
        order: 430,
      });
    });
    expect(problems(files)).toContain(
      'results/afca.yaml: winners.pic[1]: Unrecognized key: "order"',
    );
  });

  it("warns on near-duplicate person spellings for the same film", () => {
    const warnings: string[] = [];
    const files = mutated("results/afca.yaml", (doc) => {
      (doc as { winners: { actr: unknown[] } }).winners.actr.push({
        type: "win",
        film: "obsession",
        person: "Inde Navarete",
      });
    });
    parseSeasonData(files, (message) => warnings.push(message));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('Possible misspelling for film "obsession"');
    expect(warnings[0]).toContain('"Inde Navarrette"');
    expect(warnings[0]).toContain('"Inde Navarete"');
    expect(warnings[0]).toContain(".person:");
  });

  it("does not warn on repeated names or similar names under other films", () => {
    const files = loadFiles();
    const bag = files as Record<string, string>;
    for (const key of Object.keys(bag)) {
      if (key.startsWith("results/")) delete bag[key];
    }
    files["results/afca.yaml"] =
      "winners:\n  actr:\n" +
      "    - { type: win, film: obsession, person: Jane Doe }\n" +
      "    - { type: win, film: debut, person: Jane Dae }\n";
    files["results/afcc.yaml"] =
      "winners:\n  actr:\n" +
      "    - { type: win, film: obsession, person: Jane Doe }\n";
    const warnings: string[] = [];
    parseSeasonData(files, (message) => warnings.push(message));
    expect(warnings).toEqual([]);
  });
});
