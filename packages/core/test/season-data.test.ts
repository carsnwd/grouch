import { describe, expect, it } from "vitest";
import { parse, stringify } from "yaml";
import {
  parseSeasonData,
  type SeasonFile,
  type SeasonFiles,
  seasonFiles,
} from "../src/data/season-data";
import { rawFiles } from "./season-fixture";

/** All six real files as strings; fails the test if any failed to load. */
const loadFiles = (): Record<SeasonFile, string> => {
  const files = { ...rawFiles };
  const loaded = {} as Record<SeasonFile, string>;
  for (const name of seasonFiles) {
    const value = files[name];
    if (typeof value !== "string") throw new Error(`${name} failed to load`);
    loaded[name] = value;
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
      bodies.push({ ...bodies[0] });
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
    expect(problems(files)).toContain(
      'categories.yaml: [11].id: Duplicate category ID "pic"',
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
      const fests = doc as { id: string; topFilm: string }[];
      fests[0].id = "bogusfest";
      fests[1].topFilm = "bogusfilm";
    });
    const message = problems(files);
    expect(message).toContain(
      'festivals.yaml: [0].id: Unknown body ID "bogusfest"',
    );
    expect(message).toContain(
      'festivals.yaml: [1].topFilm: Unknown film ID "bogusfilm"',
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
