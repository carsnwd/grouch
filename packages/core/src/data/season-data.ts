import { parseDocument } from "yaml";
import { z } from "zod";
import type { Body } from "../catalog";
import type { Result } from "../results";
import { toEventId } from "./index.ts";
import type { BodyId, FilmId } from "./index";
import {
  baseCategoryIdSchema,
  bodyIdSchema,
  bodySchema,
  calendarSchema,
  categoryIdSchema,
  categorySchema,
  festivalSchema,
  filmIdSchema,
  filmSchema,
  resultFileSchema,
  seasonResultSchema,
  shortlistBodySchema,
  tiersSchema,
} from "./schema.ts";
import type { SeasonData } from "./season-types";

export const seasonFiles = [
  "films.yaml",
  "bodies.yaml",
  "categories.yaml",
  "shortlists.yaml",
  "festivals.yaml",
  "calendar.yaml",
] as const;

export type ResultFile = `results/${string}.yaml`;
export type SeasonFile = (typeof seasonFiles)[number] | ResultFile;
export type SeasonFiles = Partial<Record<SeasonFile, string | Error>>;

export function isResultFile(name: string): name is ResultFile {
  return /^results\/[^/]+\.yaml$/.test(name);
}

/** Levenshtein edit distance over NFC code points (standard two-row DP). */
const editDistance = (a: string, b: string): number => {
  const from = Array.from(a.normalize("NFC"));
  const to = Array.from(b.normalize("NFC"));
  let prev = Array.from({ length: to.length + 1 }, (_, j) => j);
  for (let i = 1; i <= from.length; i++) {
    const curr = [i];
    for (let j = 1; j <= to.length; j++) {
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + (from[i - 1] === to[j - 1] ? 0 : 1),
      );
    }
    prev = curr;
  }
  return prev[to.length];
};

type Path = readonly (string | number | symbol)[];

interface Schema<T> {
  safeParse(
    value: unknown,
  ): { success: true; data: T } | { success: false; error: z.ZodError };
}

interface Entry<T> {
  readonly index: number;
  readonly value: T;
}

export function parseSeasonData(
  files: SeasonFiles,
  warn: (message: string) => void = () => {},
): SeasonData {
  const problems: string[] = [];

  const formatPath = (path: Path): string => {
    if (path.length === 0) return "$";
    let out = "";
    for (const segment of path) {
      out +=
        typeof segment === "number"
          ? `[${segment}]`
          : out === ""
            ? String(segment)
            : `.${String(segment)}`;
    }
    return out;
  };

  const add = (file: SeasonFile, path: Path, message: string) => {
    problems.push(`${file}: ${formatPath(path)}: ${message}`);
  };

  const addIssues = (
    file: SeasonFile,
    basePath: Path,
    issues: readonly { path: readonly PropertyKey[]; message: string }[],
  ) => {
    for (const issue of issues) {
      add(file, [...basePath, ...issue.path], issue.message);
    }
  };

  const check = <T>(
    file: SeasonFile,
    basePath: Path,
    value: unknown,
    schema: Schema<T>,
  ): T | undefined => {
    const parsed = schema.safeParse(value);
    if (parsed.success) return parsed.data;
    addIssues(file, basePath, parsed.error.issues);
    return undefined;
  };

  const entries = <T>(
    file: SeasonFile,
    basePath: Path,
    value: unknown,
    schema: Schema<T>,
  ): Entry<T>[] => {
    const list = check(file, basePath, value, z.array(z.unknown()));
    if (!list) return [];
    const out: Entry<T>[] = [];
    list.forEach((entry, index) => {
      const parsed = schema.safeParse(entry);
      if (parsed.success) {
        out.push({ index, value: parsed.data });
      } else {
        addIssues(file, [...basePath, index], parsed.error.issues);
      }
    });
    return out;
  };

  const load = (file: SeasonFile): unknown => {
    const source = files[file];
    if (source === undefined) {
      add(file, [], "file not loaded");
      return undefined;
    }
    if (source instanceof Error) {
      add(file, [], source.message);
      return undefined;
    }
    const document = parseDocument(source, {
      strict: true,
      uniqueKeys: true,
    });
    for (const error of document.errors) add(file, [], error.message);
    for (const warning of document.warnings) add(file, [], warning.message);
    if (document.errors.length > 0) return undefined;
    try {
      return document.toJS({ maxAliasCount: 0 });
    } catch (error) {
      add(file, [], error instanceof Error ? error.message : String(error));
      return undefined;
    }
  };

  const filmsValue = load("films.yaml");
  const bodiesValue = load("bodies.yaml");
  const categoriesValue = load("categories.yaml");
  const shortlistsValue = load("shortlists.yaml");
  const festivalsValue = load("festivals.yaml");
  const calendarValue = load("calendar.yaml");

  const filmEntries =
    filmsValue === undefined
      ? []
      : entries("films.yaml", [], filmsValue, filmSchema);

  let tiers: SeasonData["tiers"] | undefined;
  let bodyEntries: Entry<Body>[] = [];
  if (bodiesValue !== undefined) {
    const wrapper = check(
      "bodies.yaml",
      [],
      bodiesValue,
      z.strictObject({ tiers: z.unknown(), bodies: z.unknown() }),
    );
    if (wrapper !== undefined) {
      tiers = check("bodies.yaml", ["tiers"], wrapper.tiers, tiersSchema);
      bodyEntries = entries(
        "bodies.yaml",
        ["bodies"],
        wrapper.bodies,
        bodySchema,
      );
    }
  }

  const categoryEntries =
    categoriesValue === undefined
      ? []
      : entries("categories.yaml", [], categoriesValue, categorySchema);

  let shortlistBody: BodyId | undefined;
  let intlEntries: Entry<FilmId>[] = [];
  let docEntries: Entry<FilmId>[] = [];
  if (shortlistsValue !== undefined) {
    const wrapper = check(
      "shortlists.yaml",
      [],
      shortlistsValue,
      z.strictObject({
        body: z.unknown(),
        intl: z.unknown(),
        doc: z.unknown(),
      }),
    );
    if (wrapper !== undefined) {
      shortlistBody = check(
        "shortlists.yaml",
        ["body"],
        wrapper.body,
        shortlistBodySchema,
      );
      intlEntries = entries(
        "shortlists.yaml",
        ["intl"],
        wrapper.intl,
        filmIdSchema,
      );
      docEntries = entries(
        "shortlists.yaml",
        ["doc"],
        wrapper.doc,
        filmIdSchema,
      );
    }
  }

  const festivalEntries =
    festivalsValue === undefined
      ? []
      : entries("festivals.yaml", [], festivalsValue, festivalSchema);

  const calendarEntries =
    calendarValue === undefined
      ? []
      : entries("calendar.yaml", [], calendarValue, calendarSchema);

  const indexIds = (
    file: SeasonFile,
    basePath: Path,
    label: string,
    items: readonly Entry<{ id: string }>[],
  ): Set<string> => {
    const ids = new Set<string>();
    for (const { index, value } of items) {
      if (ids.has(value.id)) {
        add(
          file,
          [...basePath, index, "id"],
          `Duplicate ${label} ID "${value.id}"`,
        );
      } else {
        ids.add(value.id);
      }
    }
    return ids;
  };

  const filmIds = indexIds("films.yaml", [], "film", filmEntries);
  const bodyIds = indexIds("bodies.yaml", ["bodies"], "body", bodyEntries);
  const categoryIds = indexIds(
    "categories.yaml",
    [],
    "category",
    categoryEntries,
  );
  indexIds("festivals.yaml", [], "festival", festivalEntries);

  if (categoriesValue !== undefined) {
    for (const { index, value: category } of categoryEntries) {
      if (category.base !== undefined && !categoryIds.has(category.base)) {
        add(
          "categories.yaml",
          [index, "base"],
          `Unknown category ID "${category.base}"`,
        );
      }
    }
  }

  for (const { index, value: body } of bodyEntries) {
    const seenEvents = new Set<string>();
    const seenKinds = new Set<string>();
    body.events.forEach((event, i) => {
      const eventPath: Path = ["bodies", index, "events", i];
      if (seenEvents.has(event.id)) {
        add(
          "bodies.yaml",
          [...eventPath, "id"],
          `Duplicate event ID "${event.id}"`,
        );
      } else {
        seenEvents.add(event.id);
      }
      if (seenKinds.has(event.kind)) {
        add(
          "bodies.yaml",
          [...eventPath, "kind"],
          `Duplicate ${event.kind} event in body "${body.id}"`,
        );
      } else {
        seenKinds.add(event.kind);
      }
      const expected = `${body.id}.${event.kind}`;
      if (event.id !== expected) {
        add(
          "bodies.yaml",
          [...eventPath, "id"],
          `Event ID "${event.id}" does not match "${expected}"`,
        );
      }
      const seen = new Set<string>();
      event.cats.forEach((cat, j) => {
        const path: Path = [...eventPath, "cats", j];
        if (seen.has(cat)) {
          add("bodies.yaml", path, `Duplicate category "${cat}"`);
          return;
        }
        seen.add(cat);
        if (categoriesValue !== undefined && !categoryIds.has(cat)) {
          add("bodies.yaml", path, `Unknown category "${cat}"`);
        }
      });
    });
  }

  const checkShortlist = (key: "intl" | "doc", list: Entry<FilmId>[]) => {
    const seen = new Set<string>();
    for (const { index, value } of list) {
      if (seen.has(value)) {
        add("shortlists.yaml", [key, index], `Duplicate film ID "${value}"`);
      } else {
        seen.add(value);
      }
      if (filmsValue !== undefined && !filmIds.has(value)) {
        add("shortlists.yaml", [key, index], `Unknown film ID "${value}"`);
      }
    }
  };
  checkShortlist("intl", intlEntries);
  checkShortlist("doc", docEntries);

  if (
    shortlistBody !== undefined &&
    bodiesValue !== undefined &&
    !bodyIds.has(shortlistBody)
  ) {
    add("shortlists.yaml", ["body"], `Unknown body ID "${shortlistBody}"`);
  }

  if (shortlistsValue !== undefined && categoriesValue !== undefined) {
    for (const key of ["intl", "doc"] as const) {
      if (!categoryIds.has(key)) {
        add("shortlists.yaml", [key], `Unknown category ID "${key}"`);
      }
    }
  }

  for (const { index, value: festival } of festivalEntries) {
    if (
      festival.body !== undefined &&
      bodiesValue !== undefined &&
      !bodyIds.has(festival.body)
    ) {
      add(
        "festivals.yaml",
        [index, "body"],
        `Unknown body ID "${festival.body}"`,
      );
    }
    if (festival.topFilm !== "") {
      // A juried top prize implies the festival hands out awards through an
      // award body; noncompetitive recaps (e.g. nyff) leave both empty.
      if (festival.body === undefined) {
        add(
          "festivals.yaml",
          [index, "topFilm"],
          `Top film "${festival.topFilm}" requires a body`,
        );
      }
      if (filmsValue !== undefined && !filmIds.has(festival.topFilm)) {
        add(
          "festivals.yaml",
          [index, "topFilm"],
          `Unknown film ID "${festival.topFilm}"`,
        );
      }
    }
  }

  // Result files: results/<bodyId>.yaml names an award body; its
  // nominations:/winners: sections resolve to that body's event of the same
  // kind, then category.
  const bodyById = new Map(bodyEntries.map(({ value }) => [value.id, value]));
  const shortlistEvent =
    shortlistBody === undefined
      ? undefined
      : bodyById.get(shortlistBody)?.events.find((e) => e.kind === "winners");
  if (bodiesValue !== undefined && shortlistBody !== undefined) {
    if (shortlistEvent === undefined) {
      add(
        "shortlists.yaml",
        ["body"],
        `Body "${shortlistBody}" has no winners event`,
      );
    } else {
      for (const key of ["intl", "doc"] as const) {
        const listed = key === "intl" ? intlEntries : docEntries;
        if (
          listed.length > 0 &&
          !(shortlistEvent.cats as readonly string[]).includes(key)
        ) {
          add(
            "shortlists.yaml",
            [key],
            `Category "${key}" is not listed in event "${shortlistEvent.id}" cats`,
          );
        }
      }
    }
  }
  const resultsByBody = new Map<BodyId, Result[]>();
  const resultIdentities = new Set<string>();
  if (shortlistBody !== undefined) {
    const slEvent = toEventId(shortlistBody, "winners");
    for (const { value: film } of intlEntries) {
      resultIdentities.add(JSON.stringify([slEvent, "intl", "list", film, ""]));
    }
    for (const { value: film } of docEntries) {
      resultIdentities.add(JSON.stringify([slEvent, "doc", "list", film, ""]));
    }
  }
  const spellings = new Map<FilmId, string[]>();
  const warnings: string[] = [];

  for (const file of Object.keys(files).filter(isResultFile).sort()) {
    const stem = file.slice("results/".length, -".yaml".length);
    const bodyId = check(file, [], stem, bodyIdSchema);
    if (bodyId === undefined) continue;
    const body = bodyById.get(bodyId);
    if (bodiesValue !== undefined && body === undefined) {
      add(file, [], `Unknown body ID "${stem}"`);
    }
    const value = load(file);
    if (value === undefined) continue;
    const parsed = check(file, [], value, resultFileSchema);
    if (parsed === undefined) continue;
    for (const section of ["nominations", "winners"] as const) {
      const record = parsed[section];
      if (record === undefined) continue;
      const event = body?.events.find((e) => e.kind === section);
      if (body !== undefined && event === undefined) {
        add(file, [section], `Body "${bodyId}" has no ${section} event`);
        continue;
      }
      for (const [rawCat, list] of Object.entries(record)) {
        const path: Path = [section, rawCat];
        if (categoriesValue !== undefined && !categoryIds.has(rawCat)) {
          add(file, path, `Unknown category "${rawCat}"`);
        } else if (
          event !== undefined &&
          !(event.cats as readonly string[]).includes(rawCat)
        ) {
          add(
            file,
            path,
            `Category "${rawCat}" is not listed in event "${event.id}" cats`,
          );
        }
        const cat = categoryIdSchema.parse(rawCat);
        for (const { index, value: entry } of entries(
          file,
          path,
          list,
          seasonResultSchema,
        )) {
          const rowPath: Path = [...path, index];
          if (filmsValue !== undefined && !filmIds.has(entry.film)) {
            add(file, [...rowPath, "film"], `Unknown film ID "${entry.film}"`);
          }
          if (event !== undefined) {
            const identity = JSON.stringify([
              event.id,
              cat,
              entry.type,
              entry.film,
              entry.person ?? "",
            ]);
            if (resultIdentities.has(identity)) {
              add(file, rowPath, `Duplicate result ${identity}`);
            } else {
              resultIdentities.add(identity);
            }
          }
          if (entry.person !== undefined && entry.person !== "") {
            const prior = spellings.get(entry.film) ?? [];
            if (!prior.includes(entry.person)) {
              for (const other of prior) {
                const distance = editDistance(entry.person, other);
                if (distance >= 1 && distance <= 2) {
                  warnings.push(
                    `${file}: ${formatPath([
                      ...rowPath,
                      "person",
                    ])}: Possible misspelling for film "${entry.film}": "${other}" vs "${entry.person}"`,
                  );
                }
              }
              prior.push(entry.person);
              spellings.set(entry.film, prior);
            }
          }
          if (event !== undefined) {
            const row: Result = {
              event: event.id,
              cat,
              type: entry.type,
              film: entry.film,
              ...(entry.person !== undefined ? { person: entry.person } : {}),
              ...(entry.note !== undefined ? { note: entry.note } : {}),
            };
            let rows = resultsByBody.get(bodyId);
            if (rows === undefined) {
              rows = [];
              resultsByBody.set(bodyId, rows);
            }
            rows.push(row);
          }
        }
      }
    }
  }

  if (problems.length > 0) {
    throw new Error(`Invalid season data:\n${problems.join("\n")}`);
  }
  for (const message of warnings) warn(message);
  if (!tiers || !shortlistBody) {
    // Unreachable: every failed check appends to problems.
    throw new Error("Season data validation did not complete");
  }

  const intl = baseCategoryIdSchema.parse("intl");
  const doc = baseCategoryIdSchema.parse("doc");
  const shortlistEventId = toEventId(shortlistBody, "winners");
  const shortlistResults: Result[] = [
    ...intlEntries.map((entry) => ({
      event: shortlistEventId,
      cat: intl,
      type: "list" as const,
      film: entry.value,
      note: "Oscar shortlist",
    })),
    ...docEntries.map((entry) => ({
      event: shortlistEventId,
      cat: doc,
      type: "list" as const,
      film: entry.value,
      note: "Oscar shortlist",
    })),
  ];

  // Results follow the data files: bodies in catalog order, each body's
  // rows in file order grouped by section and category, with the derived
  // shortlist rows spliced in at the oscars_sl catalog position.
  const results: Result[] = [];
  for (const { value: body } of bodyEntries) {
    if (body.id === shortlistBody) {
      results.push(...shortlistResults);
    }
    results.push(...(resultsByBody.get(body.id) ?? []));
  }

  return {
    films: filmEntries.map((entry) => entry.value),
    bodies: bodyEntries.map((entry) => entry.value),
    categories: categoryEntries.map((entry) => entry.value),
    tiers,
    festivals: festivalEntries.map((entry) => entry.value),
    calendarExtras: calendarEntries.map((entry) => entry.value),
    shortlistResults,
    results,
  };
}
