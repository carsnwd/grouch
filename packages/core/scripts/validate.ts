import {
  parseSeasonData,
  readSeasonFiles,
} from "../src/data/season-data.ts";

try {
  parseSeasonData(readSeasonFiles(new URL("../../../data/", import.meta.url)));
  console.log("Season data is valid.");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
