import { resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { parseSeasonData } from "../src/data/season-data.ts";
import { readSeasonFiles } from "./read-season-files.ts";

try {
  const directory = process.argv[2]
    ? pathToFileURL(resolve(process.argv[2]) + sep)
    : new URL("../../../data/", import.meta.url);
  const files = readSeasonFiles(directory);
  parseSeasonData(files, (message) => console.warn(`Warning: ${message}`));
  console.log("Season data is valid.");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
