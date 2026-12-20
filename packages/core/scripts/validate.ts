import { readFileSync } from "node:fs";
import {
  parseSeasonData,
  seasonFiles,
  type SeasonFiles,
} from "../src/data/season-data.ts";

try {
  const files: SeasonFiles = {};
  const directory = new URL("../../../data/", import.meta.url);
  for (const name of seasonFiles) {
    try {
      files[name] = readFileSync(new URL(name, directory), "utf8");
    } catch (error) {
      files[name] = error instanceof Error ? error : new Error(String(error));
    }
  }
  parseSeasonData(files);
  console.log("Season data is valid.");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
