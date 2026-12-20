import type { KeyValueStore } from "@grouch/core";

/** A store with no persistence, for tests that don't exercise storage. */
export const unavailableStore: KeyValueStore = {
  get: () => null,
  set: () => {},
};
