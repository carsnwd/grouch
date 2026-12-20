import { type Clock, createServices } from "@grouch/core";
import seasonData from "virtual:season-data";
import { localStorageStore } from "./local-storage-store";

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
  clock: systemClock,
  store: localStorageStore,
});
