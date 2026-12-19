import { describe, expect, it } from "vitest";
import { FILMS } from "../src/data";

describe("smoke", () => {
  it("loads prototype data", () => {
    expect(FILMS.length).toBeGreaterThan(0);
  });
});
