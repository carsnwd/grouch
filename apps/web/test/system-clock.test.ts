import { afterEach, expect, it, vi } from "vitest";
import { systemClock } from "../src/di/services";

afterEach(() => vi.useRealTimers());

it("systemClock.today() returns the local calendar date", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2027, 0, 7, 23, 59));
  expect(systemClock.today()).toBe("2027-01-07");
  vi.setSystemTime(new Date(2027, 0, 8));
  expect(systemClock.today()).toBe("2027-01-08");
});
