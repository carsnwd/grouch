import { describe, expect, it } from "vitest";
import { createServices } from "../src";
import { seasonData, unavailableStore } from "./season-fixture";

const { calendar } = createServices({
  data: seasonData,
  clock: { today: () => "2026-12-19" },
  store: unavailableStore,
});

describe("CalendarService", () => {
  it("lists upcoming dates including extras in chronological order", () => {
    expect(calendar.upcoming().slice(0, 8)).toEqual([
      { date: "2026-12-20", label: "St. Louis Film Critics Association" },
      {
        date: "2026-12-21",
        label: "Indiana Film Journalists Association",
      },
      {
        date: "2026-12-21",
        label: "Online Association of Female Film Critics",
      },
      { date: "2026-12-21", label: "Phoenix Film Critics Society" },
      {
        date: "2026-12-21",
        label: "Make-Up Artists & Hair Stylists nominations",
      },
      { date: "2026-12-26", label: "Minnesota Film Critics Association" },
      { date: "2027-01-03", label: "Critics Choice Awards — winners" },
      { date: "2027-01-06", label: "Actor Awards (SAG) — nominations" },
    ]);
    expect(calendar.daysUntil("2027-01-21")).toBe(33);
    expect(calendar.upcoming()).toEqual(
      expect.arrayContaining([
        { date: "2027-02-06", label: "Directors Guild — winner (Date TBA)" },
        { date: "2027-02-27", label: "Producers Guild — winner" },
        { date: "2027-03-06", label: "Independent Spirit — winners" },
      ]),
    );
  });

  it("follows a mutable clock without stale caching", () => {
    let today = "2027-01-07";
    const { calendar } = createServices({
      data: seasonData,
      clock: { today: () => today },
      store: unavailableStore,
    });
    expect(calendar.upcoming().slice(0, 2)).toEqual([
      { date: "2027-01-07", label: "Directors Guild — nominations" },
      { date: "2027-01-07", label: "BAFTA longlists" },
    ]);
    expect(calendar.daysUntil("2027-01-07")).toBe(0);
    expect(calendar.daysUntil("2027-01-06")).toBe(-1);

    today = "2027-01-15";
    expect(calendar.upcoming()[0]).toEqual({
      date: "2027-01-15",
      label: "Writers Guild — nominations (Date TBA)",
    });
  });
});
