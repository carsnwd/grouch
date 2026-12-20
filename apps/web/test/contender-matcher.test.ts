import { describe, expect, it } from "vitest";
import { matchesContender } from "../src/shared/ui/contender-matcher";

describe("matchesContender", () => {
  it("ignores case and accents on person names", () => {
    expect(matchesContender("Penelope", "The Invite", "Penélope Cruz")).toBe(
      true,
    );
    expect(
      matchesContender("inarritu", "Digger", "Alejandro G. Iñárritu"),
    ).toBe(true);
    expect(
      matchesContender("IÑÁRRITU", "Digger", "Alejandro G. Iñárritu"),
    ).toBe(true);
  });

  it("matches film titles, including multiple terms across title and person", () => {
    expect(matchesContender("digger", "Digger")).toBe(true);
    expect(matchesContender("DIGGER", "Digger")).toBe(true);
    expect(matchesContender("cruise digger", "Digger", "Tom Cruise")).toBe(
      true,
    );
    expect(
      matchesContender("penelope invite", "The Invite", "Penélope Cruz"),
    ).toBe(true);
  });

  it("treats an empty query as a match and rejects misses", () => {
    expect(matchesContender("", "Digger")).toBe(true);
    expect(matchesContender("   ", "Digger")).toBe(true);
    expect(matchesContender("transformers", "Digger")).toBe(false);
    expect(matchesContender("cruise digger", "Digger", "Tom Hanks")).toBe(
      false,
    );
  });
});
