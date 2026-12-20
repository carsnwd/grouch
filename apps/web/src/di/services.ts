import {
  buildPrototypeResults,
  type Clock,
  createServices,
} from "@grouch/core";
import seasonData from "virtual:season-data";

export const systemClock: Clock = {
  today() {
    const date = new Date();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  },
};

export const services = createServices({
  data: seasonData,
  results: buildPrototypeResults(seasonData.shortlistResults),
  clock: systemClock,
});
