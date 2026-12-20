import bodies from "../../../data/bodies.yaml?raw";
import calendar from "../../../data/calendar.yaml?raw";
import categories from "../../../data/categories.yaml?raw";
import festivals from "../../../data/festivals.yaml?raw";
import films from "../../../data/films.yaml?raw";
import shortlists from "../../../data/shortlists.yaml?raw";
import { parseSeasonData, type SeasonFiles } from "../src/data/season-data";
import type { KeyValueStore } from "../src";

const resultFiles = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>("../../../data/results/*.yaml", {
      query: "?raw",
      import: "default",
      eager: true,
    }),
  ).map(([path, content]) => [
    `results/${path.slice(path.lastIndexOf("/") + 1)}`,
    content,
  ]),
);

export const rawFiles: SeasonFiles = {
  "films.yaml": films,
  "bodies.yaml": bodies,
  "categories.yaml": categories,
  "shortlists.yaml": shortlists,
  "festivals.yaml": festivals,
  "calendar.yaml": calendar,
  ...resultFiles,
};

export const seasonData = parseSeasonData(rawFiles);

/** A store with no persistence, for tests that don't exercise storage. */
export const unavailableStore: KeyValueStore = {
  get: () => null,
  set: () => {},
};
