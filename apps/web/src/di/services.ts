import {
  type Clock,
  createServices,
  prototypeCalendarExtras,
  prototypeCatalogData,
  prototypeResults,
} from "@grouch/core";

export const systemClock: Clock = {
  today() {
    const date = new Date();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  },
};

export const services = createServices({
  data: prototypeCatalogData,
  results: prototypeResults,
  clock: systemClock,
  calendarExtras: prototypeCalendarExtras,
});
