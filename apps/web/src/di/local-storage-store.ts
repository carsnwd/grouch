import type { KeyValueStore } from "@grouch/core";

/** localStorage behind the KeyValueStore port. Every access is guarded so
 *  disabled, blocked or full storage degrades to no persistence. */
export const localStorageStore: KeyValueStore = {
  get(key) {
    try {
      return globalThis.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      globalThis.localStorage.setItem(key, value);
    } catch {
      /* Storage may be disabled or full. */
    }
  },
};
