import { readFileSync } from "node:fs";
import { parseDocument } from "yaml";
import { z } from "zod";
import type { Body } from "../catalog";
import type { Result } from "../results";
import type { BodyId, FilmId } from "./index";
import {
  baseCategoryIdSchema,
  bodySchema,
  calendarSchema,
  categorySchema,
  festivalSchema,
  filmIdSchema,
  filmSchema,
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

export type SeasonFile = (typeof seasonFiles)[number];
export type SeasonFiles = Partial<Record<SeasonFile, string | Error>>;

export function readSeasonFiles(directory: URL): SeasonFiles {
  const files: SeasonFiles = {};
  for (const name of seasonFiles) {
    try {
      files[name] = readFileSync(new URL(name, directory), "utf8");
    } catch (error) {
      files[name] = error instanceof Error ? error : new Error(String(error));
    }
  }
  return files;
}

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

export function parseSeasonData(files: SeasonFiles): SeasonData {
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

  for (const { index, value: body } of bodyEntries) {
    const seen = new Set<string>();
    body.cats?.forEach((cat, j) => {
      const path: Path = ["bodies", index, "cats", j];
      if (seen.has(cat)) {
        add("bodies.yaml", path, `Duplicate category "${cat}"`);
        return;
      }
      seen.add(cat);
      // "cast" is the legacy SAG ensemble category: known to Cat but
      // intentionally omitted from the prediction catalog.
      if (
        categoriesValue !== undefined &&
        cat !== "cast" &&
        !categoryIds.has(cat)
      ) {
        add("bodies.yaml", path, `Unknown category "${cat}"`);
      }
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
    // nyff is a noncompetitive showcase recap; it has no award body and no
    // juried top prize, so the empty topFilm sentinel needs no body.
    const exempt = festival.id === "nyff" && festival.topFilm === "";
    if (!exempt && bodiesValue !== undefined && !bodyIds.has(festival.id)) {
      add("festivals.yaml", [index, "id"], `Unknown body ID "${festival.id}"`);
    }
    if (
      festival.topFilm !== "" &&
      filmsValue !== undefined &&
      !filmIds.has(festival.topFilm)
    ) {
      add(
        "festivals.yaml",
        [index, "topFilm"],
        `Unknown film ID "${festival.topFilm}"`,
      );
    }
  }

  if (problems.length > 0) {
    throw new Error(`Invalid season data:\n${problems.join("\n")}`);
  }
  if (!tiers || !shortlistBody) {
    // Unreachable: every failed check appends to problems.
    throw new Error("Season data validation did not complete");
  }

  const intl = baseCategoryIdSchema.parse("intl");
  const doc = baseCategoryIdSchema.parse("doc");
  const shortlistResults: Result[] = [
    ...intlEntries.map((entry) => ({
      body: shortlistBody,
      cat: intl,
      type: "list" as const,
      film: entry.value,
      note: "Oscar shortlist",
    })),
    ...docEntries.map((entry) => ({
      body: shortlistBody,
      cat: doc,
      type: "list" as const,
      film: entry.value,
      note: "Oscar shortlist",
    })),
  ];

  return {
    films: filmEntries.map((entry) => entry.value),
    bodies: bodyEntries.map((entry) => entry.value),
    categories: categoryEntries.map((entry) => entry.value),
    tiers,
    festivals: festivalEntries.map((entry) => entry.value),
    calendarExtras: calendarEntries.map((entry) => entry.value),
    shortlistResults,
  };
}
