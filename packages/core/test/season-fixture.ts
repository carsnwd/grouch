import { parseSeasonData, readSeasonFiles } from "../src/data/season-data";

export const seasonData = parseSeasonData(
  readSeasonFiles(new URL("../../../data/", import.meta.url)),
);
